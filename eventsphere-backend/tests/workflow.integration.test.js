import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { AuthSession, UploadedFile } from '../src/models/Technical.js'
import { Expo } from '../src/models/Expo.js'
import { Session } from '../src/models/Session.js'
import { Booth } from '../src/models/Booth.js'
import { Product } from '../src/models/Product.js'
import { Staff } from '../src/models/Staff.js'
import { BoothReservation } from '../src/models/BoothReservation.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { EventRegistration, SessionRegistration } from '../src/models/Registrations.js'
import { Bookmark } from '../src/models/Bookmark.js'
import { Notification } from '../src/models/Notification.js'
import { Conversation, Message } from '../src/models/Messaging.js'
import { AnalyticsEvent } from '../src/models/AnalyticsEvent.js'

const suite =
  env.isTest && env.mongodbUri && env.dbName === 'eventsphere_test' ? describe : describe.skip
suite('event participation workflow', () => {
  const app = createApp()
  const userIds = []
  const conversationIds = []
  let expoId
  let sessionId
  beforeAll(async () => {
    if (!(await connectDatabase())) throw new Error('Test database unavailable')
  }, 30000)
  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      if (conversationIds.length) {
        await Message.deleteMany({ conversationId: { $in: conversationIds } })
        await Conversation.deleteMany({ _id: { $in: conversationIds } })
      }
      if (sessionId) await SessionRegistration.deleteMany({ sessionId })
      if (userIds.length) {
        const profiles = await ExhibitorProfile.find({ userId: { $in: userIds } }).distinct('_id')
        await Product.deleteMany({ exhibitorId: { $in: profiles } })
        await Staff.deleteMany({ exhibitorId: { $in: profiles } })
        await UploadedFile.deleteMany({ ownerId: { $in: userIds } })
        await Bookmark.deleteMany({ userId: { $in: userIds } })
        await Notification.deleteMany({ userId: { $in: userIds } })
        await AuthSession.deleteMany({ userId: { $in: userIds } })
        await ExhibitorProfile.deleteMany({ userId: { $in: userIds } })
      }
      if (expoId) {
        await Product.deleteMany({ boothId: { $in: await Booth.find({ expoId }).distinct('_id') } })
        await Staff.deleteMany({ boothId: { $in: await Booth.find({ expoId }).distinct('_id') } })
        await BoothReservation.deleteMany({ expoId })
        await ExhibitorApplication.deleteMany({ expoId })
        await Booth.deleteMany({ expoId })
        await Session.deleteMany({ expoId })
        await EventRegistration.deleteMany({ expoId })
        await AnalyticsEvent.deleteMany({ expoId })
        await Expo.deleteOne({ _id: expoId })
      }
      if (userIds.length) await User.deleteMany({ _id: { $in: userIds } })
    }
    await disconnectDatabase()
  }, 30000)
  it('creates an expo, enrolls users, allocates a booth and delivers messages and notifications', async () => {
    const id = randomUUID()
    const password = 'ValidPass123'
    const adminEmail = `admin-${id}@example.test`
    const admin = await User.create({
      fullName: 'Test Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
    })
    userIds.push(admin.id)
    const organizer = request.agent(app)
    const attendee = request.agent(app)
    const exhibitor = request.agent(app)
    expect(
      (await organizer.post('/api/v1/auth/login').send({ email: adminEmail, password })).status,
    ).toBe(200)
    for (const [agent, role] of [
      [attendee, 'attendee'],
      [exhibitor, 'exhibitor'],
    ]) {
      const result = await agent.post('/api/v1/auth/register').send({
        fullName: `Test ${role} User`,
        email: `${role}-${id}@example.test`,
        password,
        role,
        consent: true,
      })
      expect(result.status).toBe(201)
      userIds.push(result.body.data.user.id)
    }
    const pastDate = await organizer.post('/api/v1/events').send({ title: 'Past date test', slug: `past-${id}`, description: 'Test event', category: 'Technology', venue: 'Past Hall', city: 'Karachi', startDate: '2001-01-01', endDate: '2030-01-11', status: 'draft' })
    expect(pastDate.status).toBe(400)
    expect(pastDate.body.code).toBe('PAST_EXPO_DATE')
    const event = await organizer.post('/api/v1/events').send({
      organizerId: admin.id,
      title: 'Test Expo',
      slug: `test-${id}`,
      description: 'Test event',
      category: 'Technology',
      venue: 'Hall',
      city: 'Karachi',
      startDate: '2030-01-10',
      endDate: '2030-01-11',
      maxAttendees: 25,
      status: 'published',
    })
    expect(event.status).toBe(201)
    expoId = event.body.data.id
    for (const field of ['registrationDeadline', 'applicationDeadline']) {
      const pastDeadline = await organizer.patch(`/api/v1/events/${expoId}`).send({ [field]: '2001-01-01' })
      expect(pastDeadline.status).toBe(400)
      expect(pastDeadline.body.code).toBe('PAST_EXPO_DATE')
    }
    const duplicateVenue = await organizer.post('/api/v1/events').send({
      title: 'Conflicting Expo', slug: `conflict-${id}`, description: 'Test event',
      category: 'Technology', venue: ' HALL ', city: 'karachi',
      startDate: '2030-01-10', endDate: '2030-01-11', status: 'draft',
    })
    expect(duplicateVenue.status).toBe(409)
    expect(duplicateVenue.body.message).toBe('An Expo is already scheduled at this venue during the selected date and time. Please select another time or venue.')
    expect((await attendee.post('/api/v1/events').send({ title: 'Unauthorized' })).status).toBe(403)
    const missingExpo = new mongoose.Types.ObjectId().toString()
    expect((await organizer.post('/api/v1/sessions').send({ expoId: missingExpo })).status).toBe(404)
    expect((await organizer.post('/api/v1/booths').send({ expoId: missingExpo })).status).toBe(404)
    expect((await organizer.patch(`/api/v1/events/${expoId}`).send({ endDate: '2029-01-01' })).status).toBe(400)
    expect((await organizer.patch(`/api/v1/events/${expoId}`).send({ title: '' })).status).toBe(422)
    const removableExpo = await organizer.post('/api/v1/events').send({
      title: 'Temporary Expo', slug: `delete-${id}`, description: 'Temporary test',
      category: 'Technology', venue: 'Other Hall', city: 'Karachi',
      startDate: '2030-01-10', endDate: '2030-01-11', maxAttendees: 25, status: 'draft',
    })
    expect(removableExpo.status).toBe(201)
    const tempId = removableExpo.body.data.id
    const conflictingEdit = await organizer.patch(`/api/v1/events/${tempId}`).send({ venue: 'Hall' })
    expect(conflictingEdit.status).toBe(409)
    expect(conflictingEdit.body.code).toBe('EXPO_VENUE_CONFLICT')
    expect((await organizer.patch(`/api/v1/events/${tempId}`).send({ title: 'Edited Temporary Expo' })).body.data.title).toBe('Edited Temporary Expo')
    expect((await organizer.delete(`/api/v1/events/${tempId}`)).status).toBe(200)
    const concurrent = await Promise.all([1, 2].map((number) => organizer.post('/api/v1/events').send({
      title: `Concurrent Expo ${number}`, slug: `concurrent-${id}-${number}`, description: 'Test event',
      category: 'Technology', venue: `Concurrent Hall ${id}`, city: 'Karachi',
      startDate: '2030-02-10', endDate: '2030-02-10', openingTime: '09:00', closingTime: '17:00', status: 'draft',
    })))
    expect(concurrent.map((result) => result.status).sort()).toEqual([201, 409])
    await organizer.delete(`/api/v1/events/${concurrent.find((result) => result.status === 201).body.data.id}`)
    expect((await organizer.get(`/api/v1/events/${tempId}`)).status).toBe(404)
    const competingRegistrations = await Promise.all([1, 2].map(() => attendee.post(`/api/v1/registrations/events/${expoId}`)))
    expect(competingRegistrations.map((response) => response.status).sort()).toEqual([201, 409])
    expect((await attendee.post(`/api/v1/registrations/events/${expoId}`)).status).toBe(409)
    expect((await organizer.delete(`/api/v1/events/${expoId}`)).status).toBe(409)
    expect((await attendee.get(`/api/v1/analytics/expos/${expoId}/summary`)).status).toBe(403)
    expect(
      (
        await exhibitor
          .put('/api/v1/profile/me')
          .send({ companyName: 'Test Company', industry: 'Technology', publicContactEnabled: true })
      ).status,
    ).toBe(200)
    const logoBytes = Buffer.from('89504e470d0a1a0a0102', 'hex')
    const logo = await exhibitor.post('/api/v1/uploads').field('category', 'companyLogo').attach('file', logoBytes, { filename: 'logo.png', contentType: 'image/png' })
    expect(logo.status).toBe(201)
    expect((await exhibitor.put('/api/v1/profile/me').send({ companyName: 'Test Company', industry: 'Technology', companyLogoUrl: logo.body.data.url, contactPhone: '03001234567' })).status).toBe(200)
    expect((await exhibitor.get('/api/v1/profile/me')).body.data.contactPhone).toBe('03001234567')
    expect((await request(app).get(logo.body.data.url)).body).toEqual(logoBytes)
    const doc = await exhibitor.post('/api/v1/uploads').field('category', 'applicationDocument').attach('file', Buffer.from('%PDF-1.7 test'), { filename: 'test.pdf', contentType: 'application/pdf' })
    expect(doc.status).toBe(201)
    expect((await request(app).get(doc.body.data.url)).status).toBe(403)
    expect((await organizer.get(doc.body.data.url)).status).toBe(200)
    const application = await exhibitor.post('/api/v1/applications/submit').send({
      expoId,
      companyDetails: { companyName: 'Test Company' },
      productsDescription: 'Services',
      documents: [doc.body.data.id],
    })
    expect(application.status).toBe(201)
    expect((await exhibitor.post('/api/v1/applications/submit').send({ expoId, companyDetails: { companyName: 'Test Company' }, productsDescription: 'Services', documents: [] })).status).toBe(409)
    expect((await organizer.post(`/api/v1/applications/${application.body.data.id}/allocate-booth`).send({ boothId: new mongoose.Types.ObjectId().toString() })).body.code).toBe('APPLICATION_NOT_APPROVED')
    expect((await exhibitor.post(`/api/v1/applications/${application.body.data.id}/allocate-booth`).send({ boothId: new mongoose.Types.ObjectId().toString() })).status).toBe(403)
    expect(
      (
        await organizer
          .patch(`/api/v1/applications/${application.body.data.id}/review`)
          .send({ status: 'approved' })
      ).status,
    ).toBe(200)
    expect((await organizer.patch(`/api/v1/applications/${application.body.data.id}/review`).send({ status: 'rejected' })).status).toBe(409)
    expect((await exhibitor.patch(`/api/v1/applications/${application.body.data.id}/review`).send({ status: 'approved' })).status).toBe(403)
    const booth = await organizer.post('/api/v1/booths').send({
      expoId,
      hallId: new mongoose.Types.ObjectId().toString(),
      boothNumber: 'A1',
      category: 'Standard',
      width: 80,
      height: 60,
      positionX: 5,
      positionY: 5,
    })
    expect(booth.status).toBe(201)
    expect((await organizer.patch(`/api/v1/booths/${booth.body.data.id}`).send({ expoId, description: 'Updated booth details' })).status).toBe(200)
    const duplicateBooth = await organizer.post('/api/v1/booths').send({ expoId, hallId: new mongoose.Types.ObjectId().toString(), boothNumber: 'A1', category: 'Standard', width: 80, height: 60, positionX: 5, positionY: 5 })
    expect(duplicateBooth.status).toBe(409)
    const secondBooth = await organizer.post('/api/v1/booths').send({ expoId, hallId: new mongoose.Types.ObjectId().toString(), boothNumber: 'A2', category: 'Standard', width: 80, height: 60, positionX: 100, positionY: 5 })
    expect(secondBooth.status).toBe(201)
    const reserve = await exhibitor
      .post('/api/v1/booth-reservations/reserve')
      .send({ expoId, boothId: booth.body.data.id })
    expect(reserve.status).toBe(201)
    const secondPending = await exhibitor.post('/api/v1/booth-reservations/reserve').send({ expoId, boothId: secondBooth.body.data.id })
    expect(secondPending.status).toBe(409)
    expect(secondPending.body.code).toBe('EXHIBITOR_BOOTH_LIMIT')
    expect((await organizer.post(`/api/v1/applications/${application.body.data.id}/allocate-booth`).send({ boothId: secondBooth.body.data.id })).body.code).toBe('EXHIBITOR_BOOTH_LIMIT')
    expect((await Booth.findById(secondBooth.body.data.id)).status).toBe('available')
    expect(
      (await organizer.patch(`/api/v1/booth-reservations/${reserve.body.data.id}/allocate`)).status,
    ).toBe(200)
    const ownBooths = await exhibitor.get('/api/v1/booths/mine')
    expect(ownBooths.body.data.some((item) => item.id === booth.body.data.id)).toBe(true)
    expect((await exhibitor.post('/api/v1/booth-reservations/reserve').send({ expoId, boothId: secondBooth.body.data.id })).body.code).toBe('EXHIBITOR_BOOTH_LIMIT')
    const product = await exhibitor.post('/api/v1/products').send({ name: 'Test product', description: 'Test showcase', boothId: booth.body.data.id, isPublished: true })
    expect(product.status).toBe(201)
    const staff = await exhibitor.post('/api/v1/staff').send({ fullName: 'Test staff', designation: 'Representative', boothId: booth.body.data.id })
    expect(staff.status).toBe(201)
    expect((await exhibitor.patch(`/api/v1/products/${product.body.data.id}`).send({ name: 'Updated product' })).body.data.name).toBe('Updated product')
    expect((await exhibitor.patch(`/api/v1/staff/${staff.body.data.id}`).send({ designation: 'Lead' })).body.data.designation).toBe('Lead')
    expect((await exhibitor.post('/api/v1/booth-reservations/reserve').send({ expoId, boothId: booth.body.data.id })).status).toBe(409)
    const session = await organizer.post('/api/v1/sessions').send({
      expoId,
      title: 'Test Session',
      description: 'Session description',
      sessionType: 'workshop',
      startTime: '2030-01-10T10:00:00.000Z',
      endTime: '2030-01-10T11:00:00.000Z',
      location: 'Room A',
      capacity: 25,
      status: 'scheduled',
    })
    expect(session.status).toBe(201)
    sessionId = session.body.data.id
    expect((await organizer.patch(`/api/v1/sessions/${sessionId}`).send({ endTime: '2030-01-10T09:00:00.000Z' })).status).toBe(400)
    expect((await attendee.post(`/api/v1/registrations/sessions/${sessionId}`)).status).toBe(201)
    expect((await organizer.delete(`/api/v1/sessions/${sessionId}`)).status).toBe(409)
    expect((await organizer.patch(`/api/v1/sessions/${sessionId}`).send({ capacity: 0 })).status).toBe(400)
    expect((await attendee.post(`/api/v1/analytics/booths/${booth.body.data.id}/visit`).send({ source: 'floorPlan' })).status).toBe(201)
    expect((await attendee.post(`/api/v1/analytics/booths/${booth.body.data.id}/visit`).send({ source: 'floorPlan' })).status).toBe(200)
    const analytics = await organizer.get(`/api/v1/analytics/expos/${expoId}/summary`)
    expect(analytics.status).toBe(200)
    expect(analytics.body.data.registrations).toBe(1)
    expect(analytics.body.data.boothTraffic[0].visits).toBe(1)
    expect(analytics.body.data.sessionPopularity[0].registrations).toBe(1)
    const report = await organizer.get(`/api/v1/analytics/expos/${expoId}/report.csv`)
    expect(report.status).toBe(200)
    expect(report.text).toContain('"booth visits","1"')
    expect(report.text).toContain('"session popularity: Test Session","1"')
    expect((await exhibitor.patch(`/api/v1/booth-reservations/${reserve.body.data.id}/release`)).status).toBe(200)
    const simultaneous = await Promise.all([booth.body.data.id, secondBooth.body.data.id].map((boothId) => exhibitor.post('/api/v1/booth-reservations/reserve').send({ expoId, boothId })))
    expect(simultaneous.map((result) => result.status).sort()).toEqual([201, 409])
    expect((await exhibitor.patch(`/api/v1/booth-reservations/${simultaneous.find((result) => result.status === 201).body.data.id}/release`)).status).toBe(200)
    const directAssignment = await organizer.post(`/api/v1/applications/${application.body.data.id}/allocate-booth`).send({ boothId: secondBooth.body.data.id })
    expect(directAssignment.status).toBe(201)
    expect(directAssignment.body.data.status).toBe('confirmed')
    expect((await Booth.findById(secondBooth.body.data.id)).status).toBe('allocated')
    expect((await organizer.patch(`/api/v1/booths/${secondBooth.body.data.id}`).send({ status: 'available' })).status).toBe(400)
    expect((await organizer.patch(`/api/v1/booths/${secondBooth.body.data.id}`).send({ $set: { status: 'available' } })).status).toBe(400)
    expect((await organizer.delete(`/api/v1/booths/${secondBooth.body.data.id}`)).status).toBe(409)
    expect((await exhibitor.get('/api/v1/booths/mine')).body.data.some((item) => item.id === secondBooth.body.data.id)).toBe(true)
    const secondUser = await User.create({ fullName: 'Second Test Exhibitor', email: `other-${id}@example.test`, passwordHash: await bcrypt.hash(password, 12), role: 'exhibitor' })
    userIds.push(secondUser.id)
    const secondProfile = await ExhibitorProfile.create({ userId: secondUser.id, companyName: 'Other Company', industry: 'Technology' })
    const secondApplication = await ExhibitorApplication.create({ expoId, exhibitorId: secondProfile.id, status: 'approved', companyDetails: { companyName: 'Other Company' }, productsDescription: 'Services' })
    const alreadyTaken = await organizer.post(`/api/v1/applications/${secondApplication.id}/allocate-booth`).send({ boothId: secondBooth.body.data.id })
    expect(alreadyTaken.status).toBe(409)
    expect(alreadyTaken.body.code).toBe('BOOTH_UNAVAILABLE')
    expect((await exhibitor.patch(`/api/v1/booth-reservations/${directAssignment.body.data.id}/release`)).status).toBe(200)
    expect((await Booth.findById(secondBooth.body.data.id)).status).toBe('available')
    const competing = await Promise.all([application.body.data.id, secondApplication.id].map((id) => organizer.post(`/api/v1/applications/${id}/allocate-booth`).send({ boothId: secondBooth.body.data.id })))
    expect(competing.map((item) => item.status).sort()).toEqual([201, 409])
    expect((await Booth.findById(secondBooth.body.data.id)).status).toBe('allocated')
    expect(await BoothReservation.countDocuments({ boothId: secondBooth.body.data.id, status: 'confirmed' })).toBe(1)
    expect((await organizer.patch(`/api/v1/booth-reservations/${competing.find((item) => item.status === 201).body.data.id}/release`)).status).toBe(200)
    expect((await exhibitor.get(`/api/v1/products/${product.body.data.id}`)).body.data.boothId).toBeUndefined()
    expect((await exhibitor.get(`/api/v1/staff/${staff.body.data.id}`)).body.data.boothId).toBeUndefined()
    expect((await exhibitor.delete(`/api/v1/products/${product.body.data.id}`)).status).toBe(200)
    expect((await exhibitor.delete(`/api/v1/staff/${staff.body.data.id}`)).status).toBe(200)
    expect(
      (await attendee.post(`/api/v1/bookmarks/${sessionId}/toggle`).send({ reminderEnabled: true }))
        .status,
    ).toBe(201)
    expect(
      (await organizer.patch(`/api/v1/sessions/${sessionId}`).send({ location: 'Room B' })).status,
    ).toBe(200)
    const notifications = await attendee.get('/api/v1/notifications')
    expect(notifications.body.data.some((item) => item.type === 'scheduleUpdate')).toBe(true)
    const conversation = await attendee
      .post('/api/v1/conversations')
      .send({ participantId: userIds[2] })
    expect(conversation.status).toBe(201)
    conversationIds.push(conversation.body.data.id)
    expect(
      (
        await attendee
          .post(`/api/v1/conversations/${conversation.body.data.id}/messages`)
          .send({ content: 'Test inquiry' })
      ).status,
    ).toBe(201)
    const messages = await exhibitor.get(
      `/api/v1/conversations/${conversation.body.data.id}/messages`,
    )
    expect(messages.body.data.some((item) => item.content === 'Test inquiry')).toBe(true)
    const exhibitorNotifications = await exhibitor.get('/api/v1/notifications')
    expect(exhibitorNotifications.body.data.some((item) => item.type === 'message')).toBe(true)
  }, 120000)
})
