import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { Expo } from '../models/Expo.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { Booth } from '../models/Booth.js'
import { BoothReservation } from '../models/BoothReservation.js'
import { Session } from '../models/Session.js'
import { EventRegistration, SessionRegistration } from '../models/Registrations.js'
import { Bookmark } from '../models/Bookmark.js'
import { Notification } from '../models/Notification.js'
import { UploadedFile } from '../models/Technical.js'
import { Product } from '../models/Product.js'
import { Staff } from '../models/Staff.js'
import { AnalyticsEvent } from '../models/AnalyticsEvent.js'
import { badRequest, conflict, forbidden, notFound } from '../errors/AppError.js'
import { env } from '../config/env.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { notifyAdministrators } from '../services/realtimeNotificationService.js'
import { historyCutoff } from '../utils/eventDates.js'
import { resourceSearch } from '../utils/resourceSearch.js'
import { withBoothReservationLock } from '../services/boothReservationLock.js'

async function profileFor(userId) {
  const profile = await ExhibitorProfile.findOne({ userId })
  if (!profile) throw badRequest('Create an exhibitor profile first', 'PROFILE_REQUIRED')
  return profile
}

export const myProfile = asyncHandler(async (req, res) =>
  sendSuccess(res, { data: await ExhibitorProfile.findOne({ userId: req.auth.userId }) }),
)
export const upsertMyProfile = asyncHandler(async (req, res) => {
  const profile = await ExhibitorProfile.findOneAndUpdate(
    { userId: req.auth.userId },
    { ...req.body, userId: req.auth.userId },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  )
  req.app.get('io')?.emit('resource:changed', {})
  sendSuccess(res, { data: profile })
})
export const submitApplication = asyncHandler(async (req, res) => {
  const useCompanyProfile = req.body.useCompanyProfile === true
  if (!useCompanyProfile) {
  if (!req.body.companyDetails || typeof req.body.companyDetails.companyName !== 'string' || !req.body.companyDetails.companyName.trim())
    throw badRequest('Company name is required')
  if (typeof req.body.productsDescription !== 'string' || !req.body.productsDescription.trim())
    throw badRequest('Please describe your products or services')
  if (req.body.companyDetails.logoUrl) {
    const match = typeof req.body.companyDetails.logoUrl === 'string' && /^\/api\/v1\/uploads\/([a-f\d]{24})$/i.exec(req.body.companyDetails.logoUrl)
    if (!match || !(await UploadedFile.exists({ _id: match[1], ownerId: req.auth.userId, category: 'companyLogo', isPublic: true })))
      throw forbidden('Please upload your own valid company logo.')
  }
  }
  const profile = await profileFor(req.auth.userId)
  if (useCompanyProfile && (!profile.companyName?.trim() || !profile.industry?.trim()))
    throw badRequest('Please complete your company name and industry in your company profile.', 'PROFILE_INCOMPLETE')
  return withBoothReservationLock(req.body.expoId, `application:${profile._id}`, async () => {
  if (await ExhibitorApplication.exists({ expoId: req.body.expoId, exhibitorId: profile._id }))
    throw conflict('You have already applied for this expo.', 'APPLICATION_ALREADY_EXISTS')
  const expo = await Expo.findOne({ _id: req.body.expoId, status: { $in: ['published', 'ongoing'] } })
  if (!expo) throw notFound('Published expo')
  if (expo.applicationDeadline && expo.applicationDeadline < historyCutoff())
    throw conflict('The application deadline has passed', 'APPLICATION_CLOSED')
  const documents = useCompanyProfile ? [] : req.body.documents || []
  if (!Array.isArray(documents) || documents.length > 10)
    throw badRequest('Up to 10 documents are allowed')
  const ownedDocuments = await UploadedFile.countDocuments({
    _id: { $in: documents },
    ownerId: req.auth.userId,
    category: 'applicationDocument',
  })
  if (ownedDocuments !== new Set(documents.map(String)).size)
    throw forbidden('Invalid application documents')
  const application = await ExhibitorApplication.create({
    expoId: req.body.expoId,
    companyDetails: useCompanyProfile ? {
      source: 'companyProfile',
      companyName: profile.companyName,
      industry: profile.industry,
      website: profile.website || '',
      contactEmail: profile.contactEmail || '',
      contactPhone: profile.contactPhone || '',
      address: profile.address?.toObject ? profile.address.toObject() : profile.address || {},
      logoUrl: profile.companyLogoUrl || '',
    } : req.body.companyDetails,
    productsDescription: useCompanyProfile ? profile.description || '' : req.body.productsDescription,
    documents,
    exhibitorId: profile._id,
    statusHistory: [{ status: 'pending', changedBy: req.auth.userId }],
  })
  req.app.get('io')?.emit('resource:changed', {})
  try {
    await notifyAdministrators(req.app.get('io'), {
      title: 'New exhibitor application',
      message: 'An exhibitor has submitted an application for review.',
      type: 'applicationSubmitted',
      relatedEntityId: application._id,
      relatedEntityType: 'ExhibitorApplication',
    })
  } catch (error) {
    req.log?.error({ err: error }, 'Administrator notification could not be saved')
  }
  sendSuccess(res, { statusCode: 201, data: application })
  }, 'Your registration is being processed. Please try again.')
})
export const reviewApplication = asyncHandler(async (req, res) => {
  if (!['approved', 'rejected'].includes(req.body.status))
    throw badRequest('Status must be approved or rejected')
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim().slice(0, 2000) : ''
  const application = await ExhibitorApplication.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    {
      $set: {
        status: req.body.status,
        rejectionReason: req.body.status === 'rejected' ? reason : '',
        reviewedBy: req.auth.userId,
        reviewedAt: new Date(),
      },
      $push: { statusHistory: { status: req.body.status, changedBy: req.auth.userId, reason } },
    },
    { new: true, runValidators: true },
  ).populate('exhibitorId')
  if (!application) {
    if (!(await ExhibitorApplication.exists({ _id: req.params.id }))) throw notFound('Application')
    throw conflict('This application has already been reviewed', 'APPLICATION_ALREADY_REVIEWED')
  }
  req.app.get('io')?.emit('resource:changed', {})
  try {
    await Notification.create({
    userId: application.exhibitorId.userId,
    title: 'Application updated',
    message: `Your application is ${req.body.status}.`,
    type: 'applicationStatus',
    relatedEntityId: application._id,
    relatedEntityType: 'ExhibitorApplication',
  })
    req.app.get('io')?.to(`user:${application.exhibitorId.userId}`).emit('notification:new', {
    type: 'applicationStatus',
    applicationId: application._id,
    status: application.status,
    })
  } catch (error) {
    req.log?.error({ err: error }, 'Application decision notification could not be saved')
  }
  sendSuccess(res, { data: application })
})
export const reserveBooth = asyncHandler(async (req, res) => {
  const profile = await profileFor(req.auth.userId)
  const application = await ExhibitorApplication.findOne({
    expoId: req.body.expoId,
    exhibitorId: profile._id,
    status: 'approved',
  })
  if (!application) throw forbidden('An approved application is required')
  const { booth, reservation } = await withBoothReservationLock(req.body.expoId, profile._id, async () => {
    const existing = await BoothReservation.exists({
      expoId: req.body.expoId, exhibitorId: profile._id,
      $or: [{ status: 'confirmed' }, { status: 'pending', expiresAt: { $gt: new Date() } }],
    })
    if (existing) throw conflict('You already have a booth reservation for this expo. Release it before reserving another booth.', 'EXHIBITOR_BOOTH_LIMIT')
    const booth = await Booth.findOneAndUpdate(
      { _id: req.body.boothId, expoId: req.body.expoId, status: 'available' },
      { $set: { status: 'reserved' }, $inc: { version: 1 } },
      { new: true },
    )
    if (!booth) throw conflict('This booth is no longer available', 'BOOTH_UNAVAILABLE')
    try {
      const reservation = await BoothReservation.create({
        boothId: booth._id,
        expoId: booth.expoId,
        exhibitorId: profile._id,
        applicationId: application._id,
        expiresAt: new Date(Date.now() + env.reservationTtlMinutes * 60000),
      })
      return { booth, reservation }
    } catch (error) {
      await Booth.updateOne({ _id: booth._id, status: 'reserved' }, { $set: { status: 'available' } })
      throw error
    }
  })
  req.app.get('io')?.emit('resource:changed', { resource: 'Booth', expoId: booth.expoId })
  sendSuccess(res, { statusCode: 201, data: reservation })
})
export const myBooths = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 100)
  const profile = await ExhibitorProfile.findOne({ userId: req.auth.userId }).select('_id')
  if (!profile)
    return sendSuccess(res, { data: [], pagination: { page, limit, total: 0, pages: 0 } })
  const statuses = ['pending', 'confirmed']
  const filter = {
    exhibitorId: profile._id,
    ...(req.query.expoId ? { expoId: req.query.expoId } : {}),
    $or: [{ status: 'confirmed' }, { status: 'pending', expiresAt: { $gt: new Date() } }],
    status: {
      $in: statuses.includes(req.query.status)
        ? [req.query.status]
        : req.query.status && req.query.status !== 'all'
          ? []
          : statuses,
    },
  }
  const search = resourceSearch('Booth', req.query.search)
  if (search) filter.boothId = { $in: await Booth.find({ $or: search }).distinct('_id') }
  const [reservations, total] = await Promise.all([
    BoothReservation.find(filter)
      .populate('boothId')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    BoothReservation.countDocuments(filter),
  ])
  const data = reservations
    .filter((item) => item.boothId)
    .map((item) => ({
      ...item.boothId.toJSON(),
      reservationId: item.id,
      reservationStatus: item.status,
    }))
  sendSuccess(res, { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})
export const allocateBooth = asyncHandler(async (req, res) => {
  const reservation = await BoothReservation.findOneAndUpdate(
    { _id: req.params.id, status: 'pending', expiresAt: { $gt: new Date() } },
    { $set: { status: 'confirmed', allocatedAt: new Date(), allocatedBy: req.auth.userId } },
    { new: true },
  )
  if (!reservation)
    throw conflict('Reservation expired or is unavailable', 'RESERVATION_UNAVAILABLE')
  try {
    const update = await Booth.updateOne(
      { _id: reservation.boothId, expoId: reservation.expoId, status: 'reserved' },
      { $set: { status: 'allocated', allocatedExhibitorId: reservation.exhibitorId } },
    )
    if (update.matchedCount !== 1)
      throw conflict('The reserved booth is no longer available', 'BOOTH_UNAVAILABLE')
  } catch (error) {
    // Do not leave a confirmed reservation pointing at an unallocated booth.
    await BoothReservation.updateOne(
      { _id: reservation._id, status: 'confirmed', allocatedBy: req.auth.userId },
      { $set: { status: 'pending' }, $unset: { allocatedAt: 1, allocatedBy: 1 } },
    )
    throw error
  }
  req.app.get('io')?.emit('resource:changed', { resource: 'Booth', expoId: reservation.expoId })
  try {
    const profile = await ExhibitorProfile.findById(reservation.exhibitorId).select('userId')
    if (profile) {
      await Notification.create({
        userId: profile.userId,
        title: 'Booth allocated',
        message: 'Your booth reservation has been approved.',
        type: 'boothAllocation',
        relatedEntityId: reservation._id,
        relatedEntityType: 'BoothReservation',
      })
      req.app
        .get('io')
        ?.to(`user:${profile.userId}`)
        .emit('notification:new', { type: 'boothAllocation' })
    }
  } catch (error) {
    req.log?.error({ err: error }, 'Booth allocation notification could not be saved')
  }
  sendSuccess(res, { data: reservation })
})
export const assignBoothToApplication = asyncHandler(async (req, res) => {
  const application = await ExhibitorApplication.findById(req.params.id)
  if (!application) throw notFound('Application')
  if (application.status !== 'approved')
    throw conflict('Approve this application before assigning a booth.', 'APPLICATION_NOT_APPROVED')
  if (!mongoose.isValidObjectId(req.body?.boothId)) throw badRequest('Select an available booth.')
  const { booth, reservation } = await withBoothReservationLock(application.expoId, application.exhibitorId, async () => {
    const existing = await BoothReservation.exists({
      expoId: application.expoId, exhibitorId: application.exhibitorId,
      $or: [{ status: 'confirmed' }, { status: 'pending', expiresAt: { $gt: new Date() } }],
    })
    if (existing) throw conflict('This exhibitor already has an active booth reservation for this expo.', 'EXHIBITOR_BOOTH_LIMIT')
    const booth = await Booth.findOneAndUpdate(
      { _id: req.body.boothId, expoId: application.expoId, status: 'available' },
      { $set: { status: 'allocated', allocatedExhibitorId: application.exhibitorId }, $inc: { version: 1 } },
      { new: true },
    )
    if (!booth) throw conflict('This booth is no longer available for this expo.', 'BOOTH_UNAVAILABLE')
    try {
      const reservation = await BoothReservation.create({
        boothId: booth._id, expoId: application.expoId, exhibitorId: application.exhibitorId,
        applicationId: application._id, status: 'confirmed', allocatedAt: new Date(),
        allocatedBy: req.auth.userId, expiresAt: new Date(Date.now() + env.reservationTtlMinutes * 60000),
      })
      return { booth, reservation }
    } catch (error) {
      await Booth.updateOne({ _id: booth._id, status: 'allocated', allocatedExhibitorId: application.exhibitorId }, { $set: { status: 'available' }, $unset: { allocatedExhibitorId: 1 } })
      throw error
    }
  })
  req.app.get('io')?.emit('resource:changed', { resource: 'Booth', expoId: application.expoId })
  try {
    const profile = await ExhibitorProfile.findById(application.exhibitorId).select('userId')
    if (profile) {
      await Notification.create({ userId: profile.userId, title: 'Booth allocated', message: `The organizer allocated booth ${booth.boothNumber} to you.`, type: 'boothAllocation', relatedEntityId: reservation._id, relatedEntityType: 'BoothReservation' })
      req.app.get('io')?.to(`user:${profile.userId}`).emit('notification:new', { type: 'boothAllocation' })
    }
  } catch (error) { req.log?.error({ err: error }, 'Booth allocation notification could not be saved') }
  sendSuccess(res, { statusCode: 201, message: 'Booth allocated', data: reservation })
})
export const releaseBooth = asyncHandler(async (req, res) => {
  const ownership =
    req.auth.role === 'exhibitor' ? { exhibitorId: (await profileFor(req.auth.userId))._id } : {}
  const reservation = await BoothReservation.findOneAndUpdate(
    { _id: req.params.id, ...ownership, status: { $in: ['pending', 'confirmed'] } },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true },
  )
  if (!reservation) throw notFound('Active reservation')
  await Booth.updateOne(
    { _id: reservation.boothId },
    { $set: { status: 'available' }, $unset: { allocatedExhibitorId: 1 } },
  )
  await Promise.all([
    Product.updateMany(
      { exhibitorId: reservation.exhibitorId, boothId: reservation.boothId },
      { $unset: { boothId: 1 } },
    ),
    Staff.updateMany(
      { exhibitorId: reservation.exhibitorId, boothId: reservation.boothId },
      { $unset: { boothId: 1 } },
    ),
  ])
  req.app.get('io')?.emit('resource:changed', { resource: 'Booth', expoId: reservation.expoId })
  sendSuccess(res, { data: reservation })
})
export const registerForExpo = asyncHandler(async (req, res) => {
  return withBoothReservationLock(req.params.expoId, `attendee:${req.auth.userId}`, async () => {
  if (await EventRegistration.exists({ expoId: req.params.expoId, attendeeId: req.auth.userId }))
    throw conflict('You have already registered for this expo.', 'REGISTRATION_ALREADY_EXISTS')
  const expo = await Expo.findOneAndUpdate(
    {
      _id: req.params.expoId,
      status: { $in: ['published', 'ongoing'] },
      endDate: { $gte: historyCutoff() },
      $expr: { $lt: ['$registrationCount', '$maxAttendees'] },
      $or: [{ registrationDeadline: null }, { registrationDeadline: { $gte: historyCutoff() } }],
    },
    { $inc: { registrationCount: 1 } },
    { new: true },
  )
  if (!expo) throw conflict('Expo registration is closed or full', 'EXPO_UNAVAILABLE')
  try {
    const registration = await EventRegistration.create({
      expoId: expo._id,
      attendeeId: req.auth.userId,
      registrationNumber: `ES-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
    })
    try {
      await AnalyticsEvent.create({
        expoId: expo._id,
        userId: req.auth.userId,
        eventType: 'expoViewed',
        entityId: expo._id,
        entityType: 'Expo',
        metadata: { action: 'registered' },
      })
    } catch (error) {
      req.log?.warn({ err: error }, 'Registration analytics could not be saved')
    }
    req.app.get('io')?.emit('resource:changed', { resource: 'EventRegistration', expoId: expo._id })
    sendSuccess(res, { statusCode: 201, data: registration })
  } catch (error) {
    await Expo.updateOne(
      { _id: expo._id, registrationCount: { $gt: 0 } },
      { $inc: { registrationCount: -1 } },
    )
    throw error
  }
  }, 'Your registration is being processed. Please try again.')
})
export const cancelExpoRegistration = asyncHandler(async (req, res) => {
  const registration = await EventRegistration.findOneAndUpdate(
    { _id: req.params.id, attendeeId: req.auth.userId, status: 'confirmed' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true },
  )
  if (!registration) throw notFound('Active registration')
  await Expo.updateOne(
    { _id: registration.expoId, registrationCount: { $gt: 0 } },
    { $inc: { registrationCount: -1 } },
  )
  req.app.get('io')?.emit('resource:changed', {})
  sendSuccess(res, { data: registration })
})
export const registerForSession = asyncHandler(async (req, res) => {
  const session = await Session.findOneAndUpdate(
    {
      _id: req.params.sessionId,
      status: 'scheduled',
      startTime: { $gt: new Date() },
      $expr: { $lt: ['$registrationCount', '$capacity'] },
    },
    { $inc: { registrationCount: 1 } },
    { new: true },
  )
  if (!session) throw conflict('Session is full or unavailable', 'SESSION_UNAVAILABLE')
  const eventRegistration = await EventRegistration.findOne({
    expoId: session.expoId,
    attendeeId: req.auth.userId,
    status: 'confirmed',
  })
  if (!eventRegistration) {
    await Session.updateOne({ _id: session._id }, { $inc: { registrationCount: -1 } })
    throw forbidden('Register for the expo first')
  }
  try {
    const data = await SessionRegistration.create({
      sessionId: session._id,
      attendeeId: req.auth.userId,
      eventRegistrationId: eventRegistration._id,
    })
    req.app.get('io')?.emit('resource:changed', {})
    sendSuccess(res, { statusCode: 201, data })
  } catch (error) {
    await Session.updateOne({ _id: session._id }, { $inc: { registrationCount: -1 } })
    throw error
  }
})
export const toggleBookmark = asyncHandler(async (req, res) => {
  const existing = await Bookmark.findOneAndDelete({
    userId: req.auth.userId,
    sessionId: req.params.sessionId,
  })
  if (existing) {
    req.app.get('io')?.to(`user:${req.auth.userId}`).emit('resource:changed', {})
    return sendSuccess(res, { message: 'Bookmark removed', data: null })
  }
  if (!(await Session.exists({ _id: req.params.sessionId, status: 'scheduled', startTime: { $gt: new Date() } })))
    throw notFound('Scheduled session')
  const data = await Bookmark.create({
    userId: req.auth.userId,
    sessionId: req.params.sessionId,
    reminderEnabled: Boolean(req.body.reminderEnabled),
  })
  req.app.get('io')?.to(`user:${req.auth.userId}`).emit('resource:changed', {})
  sendSuccess(res, { statusCode: 201, message: 'Session bookmarked', data })
})
export const recordBoothVisit = asyncHandler(async (req, res) => {
  const booth = await Booth.findById(req.params.boothId)
  if (!booth) throw notFound('Booth')
  const registered = await EventRegistration.exists({
    expoId: booth.expoId,
    attendeeId: req.auth.userId,
    status: 'confirmed',
  })
  if (!registered) throw forbidden('Register for the expo before recording a booth visit')
  const recent = await AnalyticsEvent.findOne({
    expoId: booth.expoId,
    userId: req.auth.userId,
    eventType: 'boothVisited',
    entityId: booth._id,
    createdAt: { $gte: new Date(Date.now() - 5 * 60000) },
  })
  const visit =
    recent ||
    (await AnalyticsEvent.create({
      expoId: booth.expoId,
      userId: req.auth.userId,
      eventType: 'boothVisited',
      entityId: booth._id,
      entityType: 'Booth',
      metadata: { source: req.body.source || 'floorPlan' },
    }))
  if (!recent) req.app.get('io')?.emit('resource:changed', { resource: 'AnalyticsEvent', expoId: booth.expoId })
  sendSuccess(res, {
    statusCode: recent ? 200 : 201,
    message: recent ? 'Booth visit already recorded recently' : 'Booth visit recorded',
    data: visit,
  })
})
export const analyticsSummary = asyncHandler(async (req, res) => {
  const expoId = new mongoose.Types.ObjectId(req.params.expoId)
  const sessionIds = await Session.find({ expoId }).distinct('_id')
  const [events, registrations, sessions, applications, boothTraffic, sessionPopularity] =
    await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: { expoId } },
        { $group: { _id: '$eventType', count: { $sum: 1 } } },
      ]),
      EventRegistration.countDocuments({ expoId, status: { $ne: 'cancelled' } }),
      SessionRegistration.countDocuments({
        status: { $ne: 'cancelled' },
        sessionId: { $in: sessionIds },
      }),
      ExhibitorApplication.countDocuments({ expoId, status: 'approved' }),
      AnalyticsEvent.aggregate([
        { $match: { expoId, eventType: 'boothVisited' } },
        { $group: { _id: '$entityId', visits: { $sum: 1 } } },
        { $lookup: { from: 'booths', localField: '_id', foreignField: '_id', as: 'booth' } },
        { $unwind: '$booth' },
        { $project: { _id: 0, boothId: '$_id', boothNumber: '$booth.boothNumber', visits: 1 } },
        { $sort: { visits: -1 } },
      ]),
      SessionRegistration.aggregate([
        { $match: { status: { $ne: 'cancelled' }, sessionId: { $in: sessionIds } } },
        { $group: { _id: '$sessionId', registrations: { $sum: 1 } } },
        { $lookup: { from: 'sessions', localField: '_id', foreignField: '_id', as: 'session' } },
        { $unwind: '$session' },
        { $project: { _id: 0, sessionId: '$_id', title: '$session.title', registrations: 1 } },
        { $sort: { registrations: -1 } },
      ]),
    ])
  sendSuccess(res, {
    data: {
      registrations,
      sessionRegistrations: sessions,
      approvedExhibitors: applications,
      events: Object.fromEntries(events.map((item) => [item._id, item.count])),
      boothTraffic,
      sessionPopularity,
    },
  })
})

export const analyticsReport = asyncHandler(async (req, res) => {
  const expoId = new mongoose.Types.ObjectId(req.params.expoId)
  const expo = await Expo.findById(expoId).select('title')
  if (!expo) throw notFound('Expo')
  const sessionIds = await Session.find({ expoId }).distinct('_id')
  const [
    registrations,
    sessionRegistrations,
    approvedExhibitors,
    boothTraffic,
    sessionPopularity,
  ] = await Promise.all([
    EventRegistration.countDocuments({ expoId, status: { $ne: 'cancelled' } }),
    SessionRegistration.countDocuments({
      status: { $ne: 'cancelled' },
      sessionId: { $in: sessionIds },
    }),
    ExhibitorApplication.countDocuments({ expoId, status: 'approved' }),
    AnalyticsEvent.aggregate([
      { $match: { expoId, eventType: 'boothVisited' } },
      { $group: { _id: '$entityId', visits: { $sum: 1 } } },
      { $lookup: { from: 'booths', localField: '_id', foreignField: '_id', as: 'booth' } },
      { $unwind: '$booth' },
      {
        $project: {
          _id: 0,
          label: { $concat: ['booth visits: ', '$booth.boothNumber'] },
          value: '$visits',
        },
      },
    ]),
    SessionRegistration.aggregate([
      { $match: { status: { $ne: 'cancelled' }, sessionId: { $in: sessionIds } } },
      { $group: { _id: '$sessionId', registrations: { $sum: 1 } } },
      { $lookup: { from: 'sessions', localField: '_id', foreignField: '_id', as: 'session' } },
      { $unwind: '$session' },
      {
        $project: {
          _id: 0,
          label: { $concat: ['session popularity: ', '$session.title'] },
          value: '$registrations',
        },
      },
    ]),
  ])
  const rows = [
    ['metric', 'value'],
    ['event registrations', registrations],
    ['session registrations', sessionRegistrations],
    ['approved exhibitors', approvedExhibitors],
    ['booth visits', boothTraffic.reduce((total, item) => total + item.value, 0)],
    ...boothTraffic.map((item) => [item.label, item.value]),
    ...sessionPopularity.map((item) => [item.label, item.value]),
  ]
  const csv = rows
    .map((row) => row.map((value) => {
      const text = String(value)
      const safe = /^\s*[=+@-]/.test(text) ? `'${text}` : text
      return `"${safe.replaceAll('"', '""')}"`
    }).join(','))
    .join('\n')
  res
    .set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${expo.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-analytics.csv"`,
    })
    .send(csv)
})
