import { badRequest, conflict, notFound } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { notifyResourceChange } from '../services/eventNotificationService.js'
import { Booth } from '../models/Booth.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { Session } from '../models/Session.js'
import { Bookmark } from '../models/Bookmark.js'
import { EventRegistration, SessionRegistration } from '../models/Registrations.js'
import { Product } from '../models/Product.js'
import { Expo } from '../models/Expo.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { UploadedFile } from '../models/Technical.js'
import { resourceSearch } from '../utils/resourceSearch.js'
import { scheduledExpoStatus } from '../services/expoStatusService.js'
import { scheduledSessionStatus } from '../services/sessionStatusService.js'
import { withVenueScheduleLock } from '../services/expoVenueSchedule.js'
import { assertNoSessionOverlap, withSessionScheduleLock } from '../services/sessionSchedule.js'
import { historyCutoff } from '../utils/eventDates.js'

const publicProfile = (item, req, Model) => {
  if (
    Model.modelName !== 'ExhibitorProfile' ||
    req.auth?.role === 'admin' ||
    String(item.userId) === req.auth?.userId
  )
    return item
  const value = item.toJSON()
  delete value.address
  delete value.contactPhone
  if (!value.publicContactEnabled) {
    delete value.contactEmail
    delete value.userId
  }
  return value
}

const safeFilter = (query, allowed = []) =>
  Object.fromEntries(
    allowed
      .filter((key) => typeof query[key] === 'string' && query[key] !== '')
      .map((key) => [key, query[key]]),
  )

async function validateParentExpo(Model, input) {
  if (!['Session', 'Booth'].includes(Model.modelName) || input.expoId === undefined) return
  if (!(await Expo.exists({ _id: input.expoId }))) throw notFound('Expo')
}

async function validateExpoAcceptsNewItems(Model, input) {
  if (!['Session', 'Booth'].includes(Model.modelName) || !input.expoId) return
  const expo = await Expo.findById(input.expoId)
  if (!expo) throw notFound('Expo')
  const hasEnded = expo.status === 'completed' ||
    (['published', 'ongoing'].includes(expo.status) && scheduledExpoStatus(expo) === 'completed')
  if (hasEnded)
    throw conflict('New sessions and booths cannot be added to a completed expo.', 'EXPO_COMPLETED')
}

async function validateExpoCover(Model, input, userId) {
  if (Model.modelName !== 'Expo' || input.coverImageUrl === undefined || input.coverImageUrl === '') return
  const match = typeof input.coverImageUrl === 'string' && /^\/api\/v1\/uploads\/([a-f\d]{24})$/i.exec(input.coverImageUrl)
  if (!match || !(await UploadedFile.exists({ _id: match[1], ownerId: userId, category: 'expoCover', isPublic: true })))
    throw badRequest('Please upload a valid expo image.', 'INVALID_EXPO_IMAGE')
}

async function validateTiming(Model, input, id) {
  if (!['Expo', 'Session'].includes(Model.modelName)) return
  const existing = id ? await Model.findById(id) : null
  if (id && !existing) throw notFound(Model.modelName)
  const start = input.startTime ?? input.startDate ?? existing?.startTime ?? existing?.startDate
  const end = input.endTime ?? input.endDate ?? existing?.endTime ?? existing?.endDate
  if (
    start &&
    end &&
    (Number.isNaN(new Date(start).getTime()) ||
      Number.isNaN(new Date(end).getTime()) ||
      new Date(end) < new Date(start) ||
      (Model.modelName === 'Session' && new Date(end).getTime() === new Date(start).getTime()))
  )
    throw badRequest('End date or time must be after the start')
  if (Model.modelName === 'Session' && start && end) {
    if (existing && input.expoId && String(existing.expoId) !== String(input.expoId))
      throw badRequest('A session cannot be moved to another expo.')
    const expo = await Expo.findById(input.expoId || existing?.expoId)
    if (!expo) throw notFound('Expo')
    const zone = expo.timeZone || 'Asia/Karachi'
    const startDate = historyCutoff(new Date(start), zone)
    const endDate = historyCutoff(new Date(end), zone)
    const today = historyCutoff(new Date(), zone)
    const first = new Date(expo.startDate).toISOString().slice(0, 10)
    const last = new Date(expo.endDate).toISOString().slice(0, 10)
    const unchangedStart = existing && new Date(start).getTime() === new Date(existing.startTime).getTime()
    if (!unchangedStart && startDate < today)
      throw badRequest('Session start date cannot be before the current date.', 'PAST_SESSION_DATE')
    if (startDate.toISOString().slice(0, 10) < first || endDate.toISOString().slice(0, 10) > last)
      throw badRequest('Session start and end must be within the expo dates.', 'SESSION_OUTSIDE_EXPO_DATES')
  }
  if (Model.modelName === 'Expo') {
    let today
    try { today = historyCutoff(new Date(), input.timeZone || existing?.timeZone || undefined) }
    catch { throw badRequest('Enter a valid event time zone.') }
    for (const key of ['startDate', 'endDate', 'registrationDeadline', 'applicationDeadline']) {
      const value = input[key]
      if (!value) continue
      const selected = new Date(value)
      if (Number.isNaN(selected.getTime())) throw badRequest('Enter a valid date.')
      const unchanged = existing?.[key] && selected.getTime() === new Date(existing[key]).getTime()
      if (!unchanged && selected < today) throw badRequest('You cannot select a date before the current date.', 'PAST_EXPO_DATE')
    }
    for (const key of ['registrationDeadline', 'applicationDeadline']) {
      const deadline = input[key] === undefined ? existing?.[key] : input[key]
      if (
        deadline &&
        (Number.isNaN(new Date(deadline).getTime()) ||
          (start && new Date(deadline) > new Date(start)))
      )
        throw badRequest(
          'Registration and application deadlines must be on or before the start date',
        )
    }
    const opening = input.openingTime === undefined ? existing?.openingTime : input.openingTime
    const closing = input.closingTime === undefined ? existing?.closingTime : input.closingTime
    if ([opening, closing].some((time) => time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))
      throw badRequest('Enter a valid opening and closing time')
    if (opening && closing && closing <= opening)
      throw badRequest('Closing time must be later than opening time')
  }
  const capacity = Model.modelName === 'Session' ? input.capacity : input.maxAttendees
  if (existing && capacity !== undefined && Number(capacity) < existing.registrationCount)
    throw badRequest('Capacity cannot be lower than existing registrations')
}

export const crudController = (
  Model,
  { name, filters = [], defaultFilter = {}, sort = '-createdAt' },
) => ({
  list: asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1)
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const requested = safeFilter(req.query, filters)
    const filter = { ...defaultFilter, ...requested, ...req.resourceFilter }
    const scopedFields = Object.keys(req.resourceFilter || {}).filter(
      (key) => requested[key] !== undefined,
    )
    if (scopedFields.length) filter.$and = scopedFields.map((key) => ({ [key]: requested[key] }))
    const search = resourceSearch(Model.modelName, req.query.search)
    if (search) filter.$or = search
    else if (typeof req.query.search === 'string' && req.query.search.trim())
      filter.$text = { $search: req.query.search.trim().slice(0, 100) }
    const [data, total] = await Promise.all([
      Model.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      Model.countDocuments(filter),
    ])
    let records = data.map((item) => publicProfile(item, req, Model))
    if (Model.modelName === 'Session')
      records = data.map((item) => ({ ...item.toJSON(), status: scheduledSessionStatus(item) }))
    if (Model.modelName === 'Booth' && req.auth?.role === 'admin' && data.length) {
      const exhibitorIds = data
        .filter((booth) => booth.status === 'allocated' && booth.allocatedExhibitorId)
        .map((booth) => booth.allocatedExhibitorId)
      const profiles = exhibitorIds.length
        ? await ExhibitorProfile.find({ _id: { $in: exhibitorIds } }).select('companyName')
        : []
      const names = new Map(profiles.map((profile) => [String(profile._id), profile.companyName]))
      records = data.map((booth) => ({
        ...booth.toJSON(),
        exhibitorName: booth.status === 'allocated'
          ? names.get(String(booth.allocatedExhibitorId)) || 'Exhibitor unavailable'
          : null,
      }))
    }
    if (Model.modelName === 'EventRegistration' && data.length) {
      const expos = await Expo.find({ _id: { $in: data.map((item) => item.expoId) } }).select('title')
      const names = new Map(expos.map((expo) => [String(expo._id), expo.title]))
      records = data.map((item) => ({ ...item.toJSON(), expoTitle: names.get(String(item.expoId)) || 'Expo unavailable' }))
    }
    if (Model.modelName === 'ExhibitorApplication' && data.length) {
      const expos = await Expo.find({ _id: { $in: data.map((item) => item.expoId) } }).select('title')
      const names = new Map(expos.map((expo) => [String(expo._id), expo.title]))
      records = records.map((item) => ({
        ...item.toJSON(),
        expoTitle: names.get(String(item.expoId)) || 'Expo unavailable',
      }))
    }
    if (Model.modelName === 'BoothReservation' && req.auth?.role === 'admin' && data.length) {
      const profiles = await ExhibitorProfile.find({
        _id: { $in: data.map((item) => item.exhibitorId) },
      }).select('companyName')
      const names = new Map(profiles.map((profile) => [String(profile._id), profile.companyName]))
      records = records.map((item) => ({
        ...item.toJSON(),
        exhibitorName: names.get(String(item.exhibitorId)) || 'Exhibitor unavailable',
      }))
    }
    if (Model.modelName === 'ExhibitorProfile' && data.length) {
      const products = await Product.find({
        exhibitorId: { $in: data.map((item) => item._id) },
        isPublished: true,
      }).select('exhibitorId name')
      records = records.map((item, index) => ({
        ...(typeof item.toJSON === 'function' ? item.toJSON() : item),
        products: products
          .filter((product) => String(product.exhibitorId) === String(data[index]._id))
          .map((product) => product.name),
      }))
    }
    sendSuccess(res, {
      data: records,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await Model.findOne({ _id: req.params.id, ...req.resourceFilter })
    if (!data) throw notFound(name)
    if (['ExhibitorApplication', 'EventRegistration'].includes(Model.modelName)) {
      const expo = await Expo.findById(data.expoId).select('title')
      return sendSuccess(res, { data: { ...data.toJSON(), expoTitle: expo?.title || 'Expo unavailable' } })
    }
    sendSuccess(res, { data: Model.modelName === 'Session'
      ? { ...data.toJSON(), status: scheduledSessionStatus(data) }
      : publicProfile(data, req, Model) })
  }),
  create: asyncHandler(async (req, res) => {
    if (Model.modelName === 'Expo') req.body.organizerId = req.auth.userId
    if (Model.modelName === 'Booth' && (req.body.allocatedExhibitorId !== undefined || (req.body.status && !['available', 'unavailable'].includes(req.body.status))))
      throw badRequest('Booth allocation must be managed through the reservation workflow.')
    await validateParentExpo(Model, req.body)
    await validateExpoAcceptsNewItems(Model, req.body)
    await validateExpoCover(Model, req.body, req.auth.userId)
    await validateTiming(Model, req.body)
    if (Model.modelName === 'Session' && req.body.startTime && req.body.endTime)
      req.body.status = scheduledSessionStatus(req.body)
    if (Model.modelName === 'Expo' && req.body.startDate && req.body.endDate && req.body.status && !['draft', 'cancelled'].includes(req.body.status))
      req.body.status = scheduledExpoStatus(req.body)
    const data = Model.modelName === 'Expo'
      ? await withVenueScheduleLock(req.body, () => Model.create(req.body))
      : Model.modelName === 'Session'
        ? await withSessionScheduleLock(req.body.expoId, async () => {
            await assertNoSessionOverlap(req.body)
            return Model.create(req.body)
          })
        : await Model.create(req.body)
    req.app.get('io')?.emit('resource:changed', {
      resource: Model.modelName,
      id: data.id,
      action: 'created',
      expoId: data.expoId,
    })
    sendSuccess(res, { statusCode: 201, message: `${name} created`, data })
  }),
  update: asyncHandler(async (req, res) => {
    if (Model.modelName === 'Booth') {
      const allowed = new Set(['expoId', 'hallId', 'boothNumber', 'category', 'positionX', 'positionY', 'width', 'height', 'rotation', 'description'])
      if (Object.keys(req.body).some((key) => !allowed.has(key)))
        throw badRequest('Booth allocation and status must be managed through the reservation workflow.')
      if (req.body.expoId !== undefined) {
        const existingBooth = await Booth.findById(req.params.id).select('expoId')
        if (!existingBooth) throw notFound(name)
        if (String(existingBooth.expoId) !== String(req.body.expoId)) throw badRequest('A booth cannot be moved to another expo.')
      }
    }
    await validateParentExpo(Model, req.body)
    await validateExpoCover(Model, req.body, req.auth.userId)
    await validateTiming(Model, req.body, req.params.id)
    let expoForSchedule
    if (Model.modelName === 'Expo') {
      const existing = await Model.findById(req.params.id)
      if (!existing) throw notFound(name)
      const status = req.body.status ?? existing.status
      if (!['draft', 'cancelled'].includes(status))
        req.body.status = scheduledExpoStatus({ ...existing.toObject(), ...req.body })
      const scheduleFields = ['venue', 'city', 'startDate', 'endDate', 'openingTime', 'closingTime']
      const scheduleChanged = scheduleFields.some((field) => {
        if (req.body[field] === undefined) return false
        if (['startDate', 'endDate'].includes(field))
          return new Date(req.body[field]).getTime() !== new Date(existing[field]).getTime()
        return String(req.body[field] ?? '').trim().toLowerCase() !== String(existing[field] ?? '').trim().toLowerCase()
      })
      if (scheduleChanged || (existing.status === 'cancelled' && status !== 'cancelled'))
        expoForSchedule = { ...existing.toObject(), ...req.body }
    }
    const performUpdate = () => Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    let data
    if (Model.modelName === 'Session') {
      const initial = await Model.findById(req.params.id)
      if (!initial) throw notFound(name)
      data = await withSessionScheduleLock(initial.expoId, async () => {
        const existing = await Model.findById(req.params.id)
        if (!existing) throw notFound(name)
        await validateTiming(Model, req.body, req.params.id)
        const status = req.body.status === 'cancelled' || existing.status === 'cancelled' ? 'cancelled' : 'scheduled'
        const candidate = { ...existing.toObject(), ...req.body, status }
        req.body.status = scheduledSessionStatus(candidate)
        const timingChanged = ['startTime', 'endTime'].some((field) => req.body[field] !== undefined && new Date(req.body[field]).getTime() !== new Date(existing[field]).getTime())
        if (timingChanged) await assertNoSessionOverlap({ ...candidate, status: req.body.status }, req.params.id)
        return performUpdate()
      })
    } else {
      data = expoForSchedule ? await withVenueScheduleLock(expoForSchedule, performUpdate, req.params.id) : await performUpdate()
    }
    if (!data) throw notFound(name)
    req.app.get('io')?.emit('resource:changed', {
      resource: Model.modelName,
      id: data.id,
      action: 'updated',
      expoId: data.expoId,
    })
    try {
      await notifyResourceChange(Model.modelName, data, req.app.get('io'))
    } catch (error) {
      req.log?.error({ err: error }, 'Update notifications could not be saved')
    }
    sendSuccess(res, { message: `${name} updated`, data })
  }),
  remove: asyncHandler(async (req, res) => {
    if (Model.modelName === 'Expo') {
      const filter = { expoId: req.params.id }
      const dependencies = await Promise.all([
        Booth.exists(filter),
        Session.exists(filter),
        ExhibitorApplication.exists(filter),
        EventRegistration.exists(filter),
      ])
      if (dependencies.some(Boolean))
        throw conflict(
          'This expo has related records. Cancel it instead of deleting it.',
          'EXPO_HAS_RELATED_RECORDS',
        )
    }
    if (Model.modelName === 'Session') {
      const dependencies = await Promise.all([
        SessionRegistration.exists({ sessionId: req.params.id }),
        Bookmark.exists({ sessionId: req.params.id }),
      ])
      if (dependencies.some(Boolean))
        throw conflict(
          'This session has registrations or bookmarks. Cancel it instead of deleting it.',
          'SESSION_HAS_RELATED_RECORDS',
        )
    }
    const data = Model.modelName === 'Booth'
      ? await Model.findOneAndDelete({ _id: req.params.id, status: { $in: ['available', 'unavailable'] } })
      : await Model.findByIdAndDelete(req.params.id)
    if (!data && Model.modelName === 'Booth' && await Model.exists({ _id: req.params.id }))
      throw conflict('Release the booth reservation before deleting the booth.', 'BOOTH_HAS_RESERVATION')
    if (!data) throw notFound(name)
    req.app.get('io')?.emit('resource:changed', {
      resource: Model.modelName,
      id: data.id,
      action: 'deleted',
      expoId: data.expoId,
    })
    sendSuccess(res, { message: `${name} deleted` })
  }),
})
