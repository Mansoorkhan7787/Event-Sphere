import bcrypt from 'bcryptjs'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { Expo } from '../models/Expo.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { Booth } from '../models/Booth.js'
import { BoothReservation } from '../models/BoothReservation.js'
import { Product } from '../models/Product.js'
import { Staff } from '../models/Staff.js'
import { Session } from '../models/Session.js'
import { EventRegistration, SessionRegistration } from '../models/Registrations.js'
import { Bookmark } from '../models/Bookmark.js'
import { Conversation, Message } from '../models/Messaging.js'
import { Notification } from '../models/Notification.js'
import { Feedback } from '../models/Feedback.js'
import { AnalyticsEvent } from '../models/AnalyticsEvent.js'

// This seed only adds clearly identified demo records. Existing values are preserved.
if (env.isProduction) throw new Error('Demo seeding is disabled in production')
if (!(await connectDatabase())) throw new Error('Could not connect to MongoDB')
const day = 86400000
const now = Date.now()
const at = (days) => new Date(now + days * day)
const ensure = async (Model, filter, values) => {
  await Model.updateOne(filter, { $setOnInsert: values }, { upsert: true, runValidators: true })
  return Model.findOne(filter)
}

try {
  const passwordHash = await bcrypt.hash('EventSphereDemo!2026', 12)
  const admin = await User.findOne({
    email: process.env.SEED_ADMIN_EMAIL || 'admin@eventsphere.local',
    role: 'admin',
  })
  if (!admin) throw new Error('Admin account was not found; create it before running this seed')
  const account = async (email, role, fullName) => {
    const existing = await User.findOne({ email })
    if (existing && existing.role !== role)
      throw new Error(`Unexpected role for ${email}; no changes made to this account`)
    return ensure(
      User,
      { email },
      { fullName, role, passwordHash, emailVerified: true, consentAt: new Date() },
    )
  }
  const attendee = await account('attendee@eventsphere.local', 'attendee', 'Demo Attendee')
  const exhibitor = await account('exhibitor@eventsphere.local', 'exhibitor', 'Demo Exhibitor')
  const partner = await account(
    'eventsphere-demo-partner@eventsphere.local',
    'exhibitor',
    'Demo Partner',
  )
  const profile = await ensure(
    ExhibitorProfile,
    { userId: exhibitor._id },
    {
      companyName: '[DEMO] Nexora Systems',
      industry: 'Technology',
      contactEmail: exhibitor.email,
      description: 'Demo exhibitor profile for testing.',
      publicContactEnabled: true,
    },
  )
  const partnerProfile = await ensure(
    ExhibitorProfile,
    { userId: partner._id },
    {
      companyName: '[DEMO] Health Innovations',
      industry: 'Healthcare',
      contactEmail: partner.email,
      description: 'Demo partner for testing applications.',
      publicContactEnabled: true,
    },
  )

  const makeExpo = async (slug, title, category, days, status = 'published') => {
    const found = await Expo.findOne({ slug })
    if (found && !found.title.startsWith('[DEMO]'))
      throw new Error(`Expo slug ${slug} is already in use`)
    return ensure(
      Expo,
      { slug },
      {
        organizerId: admin._id,
        title,
        description: 'Demo event for exploring EventSphere workflows.',
        category,
        venue: 'Expo Centre',
        city: 'Karachi',
        startDate: at(days),
        endDate: at(days + 2),
        openingTime: '09:00',
        closingTime: '18:00',
        applicationDeadline: at(days - 10),
        registrationDeadline: at(days - 2),
        maxAttendees: 500,
        status,
        halls: [{ name: 'Hall A', width: 1000, height: 700, unit: 'px', publishedAt: new Date() }],
        floorPlanPublishedAt: new Date(),
      },
    )
  }
  const tech = await makeExpo(
    'eventsphere-fixture-technology',
    '[DEMO] Technology Expo',
    'Technology',
    30,
  )
  const health = await makeExpo(
    'eventsphere-fixture-health',
    '[DEMO] Health & Wellness Expo',
    'Healthcare',
    60,
  )
  await makeExpo(
    'eventsphere-fixture-draft',
    '[DEMO] Future Innovation Expo (Draft)',
    'Innovation',
    90,
    'draft',
  )
  if (!tech.halls.length || !health.halls.length)
    throw new Error('Demo expo is missing its hall; existing expo was left unchanged')
  const application = await ensure(
    ExhibitorApplication,
    { expoId: tech._id, exhibitorId: profile._id },
    {
      companyDetails: {
        companyName: profile.companyName,
        industry: profile.industry,
        contactEmail: exhibitor.email,
      },
      productsDescription: 'Demo software products and services.',
      status: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
      statusHistory: [{ status: 'approved', changedBy: admin._id, changedAt: new Date() }],
    },
  )
  const pending = await ensure(
    ExhibitorApplication,
    { expoId: health._id, exhibitorId: partnerProfile._id },
    {
      companyDetails: {
        companyName: partnerProfile.companyName,
        industry: partnerProfile.industry,
        contactEmail: partner.email,
      },
      productsDescription: 'Demo health technology products.',
      status: 'pending',
      statusHistory: [{ status: 'pending', changedBy: partner._id, changedAt: new Date() }],
    },
  )
  let allocated
  for (const expo of [tech, health]) {
    for (let i = 1; i <= 4; i++) {
      const isAllocated = String(expo._id) === String(tech._id) && i === 1
      const booth = await ensure(
        Booth,
        { expoId: expo._id, boothNumber: `D-0${i}` },
        {
          hallId: expo.halls[0]._id,
          category: i === 1 ? 'Premium' : 'Standard',
          width: 150,
          height: 110,
          positionX: 40 + (i - 1) * 200,
          positionY: 80,
          status: isAllocated ? 'allocated' : 'available',
          ...(isAllocated ? { allocatedExhibitorId: profile._id } : {}),
          description: 'Demo booth',
        },
      )
      if (
        isAllocated &&
        booth.status === 'allocated' &&
        String(booth.allocatedExhibitorId) === String(profile._id)
      )
        allocated = booth
    }
  }
  if (allocated && application.status === 'approved')
    await ensure(
      BoothReservation,
      { boothId: allocated._id, exhibitorId: profile._id },
      {
        expoId: tech._id,
        applicationId: application._id,
        status: 'confirmed',
        reservedAt: new Date(),
        expiresAt: at(365),
        allocatedAt: new Date(),
        allocatedBy: admin._id,
      },
    )
  for (const [name, type] of [
    ['[DEMO] Operations Cloud', 'product'],
    ['[DEMO] Technology Consulting', 'service'],
  ])
    await ensure(
      Product,
      { exhibitorId: profile._id, name },
      {
        description: 'Demo listing for testing the exhibitor catalog.',
        category: 'Technology',
        type,
        isPublished: true,
        ...(allocated ? { boothId: allocated._id } : {}),
      },
    )
  await ensure(
    Staff,
    { exhibitorId: profile._id, email: 'demo-staff@eventsphere.local' },
    {
      fullName: 'Demo Staff Member',
      designation: 'Product Specialist',
      isActive: true,
      ...(allocated ? { boothId: allocated._id } : {}),
    },
  )

  const makeSession = (expo, title, offset, sessionType) =>
    ensure(
      Session,
      { expoId: expo._id, title },
      {
        description: 'Demo session for testing schedules and registration.',
        topic: 'Demo',
        sessionType,
        speakers: [
          {
            fullName: 'Demo Speaker',
            designation: 'Specialist',
            organization: 'Demo Organization',
          },
        ],
        startTime: new Date(expo.startDate.getTime() + offset * 3600000),
        endTime: new Date(expo.startDate.getTime() + (offset + 1) * 3600000),
        location: 'Hall A Main Stage',
        capacity: 100,
        status: 'scheduled',
      },
    )
  const firstSession = await makeSession(tech, '[DEMO] Technology Keynote', 1, 'keynote')
  const secondSession = await makeSession(tech, '[DEMO] Hands-on Workshop', 3, 'workshop')
  await makeSession(health, '[DEMO] Healthcare Innovation', 1, 'seminar')
  await makeSession(health, '[DEMO] Wellness Panel', 3, 'panelDiscussion')
  const registration = await ensure(
    EventRegistration,
    { registrationNumber: 'ES-FIXTURE-TECH-0001' },
    { expoId: tech._id, attendeeId: attendee._id, status: 'confirmed', registeredAt: new Date() },
  )
  if (
    String(registration.expoId) !== String(tech._id) ||
    String(registration.attendeeId) !== String(attendee._id)
  )
    throw new Error('Demo registration number is already in use')
  if (['confirmed', 'attended'].includes(registration.status))
    await ensure(
      SessionRegistration,
      { sessionId: firstSession._id, attendeeId: attendee._id },
      { eventRegistrationId: registration._id, status: 'confirmed', registeredAt: new Date() },
    )
  await ensure(
    Bookmark,
    { userId: attendee._id, sessionId: secondSession._id },
    { reminderEnabled: true },
  )
  // Reconcile counters for these demo entities, including any real registrations they received.
  await Expo.updateOne(
    { _id: tech._id },
    {
      $set: {
        registrationCount: await EventRegistration.countDocuments({
          expoId: tech._id,
          status: { $in: ['confirmed', 'attended'] },
        }),
      },
    },
  )
  await Session.updateOne(
    { _id: firstSession._id },
    {
      $set: {
        registrationCount: await SessionRegistration.countDocuments({
          sessionId: firstSession._id,
          status: { $in: ['confirmed', 'attended'] },
        }),
      },
    },
  )
  const conversation = await ensure(
    Conversation,
    { expoId: tech._id, participants: { $all: [attendee._id, exhibitor._id], $size: 2 } },
    { participants: [attendee._id, exhibitor._id], lastMessageAt: new Date() },
  )
  for (const [senderId, content] of [
    [attendee._id, '[DEMO] Hello, can you tell me about your products?'],
    [exhibitor._id, '[DEMO] Welcome! Please visit our demo booth.'],
  ])
    await ensure(
      Message,
      { conversationId: conversation._id, content },
      { senderId, messageType: 'text', readBy: [{ userId: senderId }] },
    )
  for (const [userId, title, message, relatedEntityId, relatedEntityType] of [
    [
      attendee._id,
      '[DEMO] Registration confirmed',
      'Your demo expo registration is confirmed.',
      registration._id,
      'EventRegistration',
    ],
    [
      exhibitor._id,
      '[DEMO] Application approved',
      'Your demo exhibitor application is approved.',
      application._id,
      'ExhibitorApplication',
    ],
    [
      admin._id,
      '[DEMO] Application awaiting review',
      'A demo exhibitor application is ready to review.',
      pending._id,
      'ExhibitorApplication',
    ],
  ])
    await ensure(
      Notification,
      { userId, title, relatedEntityId },
      { message, type: 'demo', relatedEntityType },
    )
  await ensure(
    Feedback,
    { userId: attendee._id, expoId: tech._id, subject: '[DEMO] Event experience' },
    {
      category: 'suggestion',
      description: 'This is sample feedback for testing the admin workflow.',
      rating: 5,
      status: 'open',
    },
  )
  for (const [eventType, entityId, entityType] of [
    ['expoViewed', tech._id, 'Expo'],
    ['exhibitorViewed', profile._id, 'ExhibitorProfile'],
    ['sessionBookmarked', secondSession._id, 'Session'],
    ['sessionRegistered', firstSession._id, 'Session'],
    ['inquirySent', conversation._id, 'Conversation'],
  ])
    await ensure(
      AnalyticsEvent,
      { expoId: tech._id, userId: attendee._id, eventType, entityId, 'metadata.source': 'demo' },
      { entityType, metadata: { source: 'demo' } },
    )
  console.log(
    'Demo data is ready: 2 published expos, 1 draft, 8 booths, 4 sessions, registrations, applications, messages, notifications and feedback.',
  )
} finally {
  await disconnectDatabase()
}
