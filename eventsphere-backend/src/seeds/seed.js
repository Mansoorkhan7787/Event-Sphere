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

if (env.isProduction) throw new Error('Seeding is disabled in production')
if (!env.mongodbUri) throw new Error('Set MONGODB_URI before running the seed')
await connectDatabase()
const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@eventsphere.local'
const password = process.env.SEED_ADMIN_PASSWORD
if (!password || password.length < 12)
  throw new Error('Set SEED_ADMIN_PASSWORD to at least 12 characters')
const admin = await User.findOneAndUpdate(
  { email: adminEmail },
  {
    $setOnInsert: {
      fullName: 'EventSphere Organizer',
      email: adminEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
      emailVerified: true,
    },
  },
  { upsert: true, returnDocument: 'after' },
)
const demoPasswordHash = await bcrypt.hash(
  process.env.SEED_DEMO_PASSWORD || 'EventSphereDemo!2026',
  12,
)
const exhibitorUser = await User.findOneAndUpdate(
  { email: 'exhibitor@eventsphere.local' },
  {
    $setOnInsert: {
      fullName: 'Hassan Malik',
      email: 'exhibitor@eventsphere.local',
      passwordHash: demoPasswordHash,
      role: 'exhibitor',
      emailVerified: true,
      consentAt: new Date(),
    },
  },
  { upsert: true, returnDocument: 'after' },
)
const attendee = await User.findOneAndUpdate(
  { email: 'attendee@eventsphere.local' },
  {
    $setOnInsert: {
      fullName: 'Sara Khan',
      email: 'attendee@eventsphere.local',
      passwordHash: demoPasswordHash,
      role: 'attendee',
      emailVerified: true,
      consentAt: new Date(),
    },
  },
  { upsert: true, returnDocument: 'after' },
)
const profile = await ExhibitorProfile.findOneAndUpdate(
  { userId: exhibitorUser._id },
  {
    $set: {
      companyName: 'Nexora Systems',
      description: 'Secure operational intelligence for complex organizations.',
      industry: 'Enterprise Technology',
      website: 'https://example.com',
      contactEmail: exhibitorUser.email,
      contactPhone: '+92 300 0000000',
      address: { city: 'Karachi', country: 'Pakistan' },
      publicContactEnabled: true,
    },
  },
  { upsert: true, returnDocument: 'after', runValidators: true },
)
const expo = await Expo.findOneAndUpdate(
  { slug: 'eventsphere-demo-expo' },
  {
    $set: {
      organizerId: admin._id,
      title: 'Global Tech Nexus 2027',
      slug: 'eventsphere-demo-expo',
      description:
        'A focused meeting point for technology leaders, exhibitors, workshops and applied innovation.',
      category: 'Technology',
      venue: 'Expo Centre',
      city: 'Karachi',
      startDate: new Date(Date.now() + 30 * 86400000),
      endDate: new Date(Date.now() + 32 * 86400000),
      openingTime: '09:00',
      closingTime: '18:00',
      applicationDeadline: new Date(Date.now() + 20 * 86400000),
      registrationDeadline: new Date(Date.now() + 28 * 86400000),
      maxAttendees: 2500,
      status: 'published',
      halls: [{ name: 'Hall A', width: 1000, height: 700, unit: 'px', publishedAt: new Date() }],
      floorPlanPublishedAt: new Date(),
    },
  },
  { upsert: true, returnDocument: 'after', runValidators: true },
)
const hallId = expo.halls[0]._id
const boothA = await Booth.findOneAndUpdate(
  { expoId: expo._id, boothNumber: 'A-01' },
  {
    $set: {
      hallId,
      category: 'Premium',
      width: 180,
      height: 120,
      positionX: 70,
      positionY: 90,
      status: 'allocated',
      allocatedExhibitorId: profile._id,
      description: 'Premium corner booth',
    },
  },
  { upsert: true, returnDocument: 'after', runValidators: true },
)
await Booth.findOneAndUpdate(
  { expoId: expo._id, boothNumber: 'A-02' },
  {
    $set: {
      hallId,
      category: 'Standard',
      width: 160,
      height: 110,
      positionX: 290,
      positionY: 90,
      status: 'available',
      description: 'Standard exhibition booth',
    },
  },
  { upsert: true, runValidators: true },
)
const application = await ExhibitorApplication.findOneAndUpdate(
  { expoId: expo._id, exhibitorId: profile._id },
  {
    $set: {
      companyDetails: {
        companyName: profile.companyName,
        industry: profile.industry,
        contactEmail: profile.contactEmail,
      },
      productsDescription: 'Operational intelligence and applied AI platforms.',
      status: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
      statusHistory: [{ status: 'approved', changedBy: admin._id, changedAt: new Date() }],
    },
  },
  { upsert: true, returnDocument: 'after', runValidators: true },
)
await BoothReservation.findOneAndUpdate(
  { boothId: boothA._id },
  {
    $set: {
      expoId: expo._id,
      exhibitorId: profile._id,
      applicationId: application._id,
      status: 'confirmed',
      reservedAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 86400000),
      allocatedAt: new Date(),
      allocatedBy: admin._id,
    },
  },
  { upsert: true, runValidators: true },
)
await Product.findOneAndUpdate(
  { exhibitorId: profile._id, name: 'Nexora Operations Cloud' },
  {
    $set: {
      boothId: boothA._id,
      description: 'Secure operational intelligence and workflow coordination platform.',
      category: 'Enterprise Software',
      type: 'product',
      isPublished: true,
    },
  },
  { upsert: true, runValidators: true },
)
await Staff.findOneAndUpdate(
  { exhibitorId: profile._id, email: 'staff@eventsphere.local' },
  {
    $set: {
      boothId: boothA._id,
      fullName: 'Ayesha Rahman',
      designation: 'Product Specialist',
      phone: '+92 300 1111111',
      isActive: true,
    },
  },
  { upsert: true, runValidators: true },
)
const session = await Session.findOneAndUpdate(
  { expoId: expo._id, title: 'Trustworthy AI in Operations' },
  {
    $set: {
      description:
        'Practical governance and implementation patterns for trustworthy operational AI.',
      topic: 'Applied AI',
      sessionType: 'keynote',
      speakers: [
        { fullName: 'Dr Amina Qureshi', designation: 'Research Lead', organization: 'Nexora Labs' },
      ],
      startTime: new Date(Date.now() + 30 * 86400000 + 10 * 3600000),
      endTime: new Date(Date.now() + 30 * 86400000 + 11 * 3600000),
      location: 'Hall A Main Stage',
      capacity: 300,
      status: 'scheduled',
    },
  },
  { upsert: true, returnDocument: 'after', runValidators: true },
)
const eventRegistration = await EventRegistration.findOneAndUpdate(
  { expoId: expo._id, attendeeId: attendee._id },
  {
    $setOnInsert: {
      registrationNumber: 'ES-DEMO-0001',
      status: 'confirmed',
      registeredAt: new Date(),
    },
  },
  { upsert: true, returnDocument: 'after' },
)
await SessionRegistration.findOneAndUpdate(
  { sessionId: session._id, attendeeId: attendee._id },
  {
    $setOnInsert: {
      eventRegistrationId: eventRegistration._id,
      status: 'confirmed',
      registeredAt: new Date(),
    },
  },
  { upsert: true },
)
await Bookmark.findOneAndUpdate(
  { userId: attendee._id, sessionId: session._id },
  { $set: { reminderEnabled: true } },
  { upsert: true },
)
let conversation = await Conversation.findOne({
  participants: { $all: [admin._id, exhibitorUser._id], $size: 2 },
  expoId: expo._id,
})
if (!conversation)
  conversation = await Conversation.create({
    participants: [admin._id, exhibitorUser._id],
    expoId: expo._id,
    lastMessageAt: new Date(),
  })
await Message.findOneAndUpdate(
  {
    conversationId: conversation._id,
    content: 'Welcome to Global Tech Nexus. Your booth allocation is confirmed.',
  },
  { $setOnInsert: { senderId: admin._id, messageType: 'text', readBy: [{ userId: admin._id }] } },
  { upsert: true },
)
await Notification.findOneAndUpdate(
  { userId: exhibitorUser._id, relatedEntityId: application._id, type: 'applicationStatus' },
  {
    $setOnInsert: {
      title: 'Application approved',
      message: 'Your application for Global Tech Nexus 2027 is approved.',
      relatedEntityType: 'ExhibitorApplication',
    },
  },
  { upsert: true },
)
await Feedback.findOneAndUpdate(
  { userId: attendee._id, expoId: expo._id, subject: 'Accessible floor plan' },
  {
    $setOnInsert: {
      category: 'suggestion',
      description: 'Please retain the accessible list alternative for the floor plan.',
      rating: 5,
      status: 'open',
    },
  },
  { upsert: true },
)
await AnalyticsEvent.findOneAndUpdate(
  {
    expoId: expo._id,
    userId: attendee._id,
    eventType: 'attendeeCheckedIn',
    entityId: eventRegistration._id,
  },
  { $setOnInsert: { entityType: 'EventRegistration', metadata: { source: 'seed' } } },
  { upsert: true },
)
await disconnectDatabase()
console.log(
  `Seed complete. Admin: ${adminEmail}; exhibitor: ${exhibitorUser.email}; attendee: ${attendee.email}`,
)
