import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { historyCutoff } from '../src/utils/eventDates.js'
import { Expo } from '../src/models/Expo.js'
import { EventRegistration } from '../src/models/Registrations.js'
import { User } from '../src/models/User.js'

const suite =
  env.isTest && env.mongodbUri && env.dbName === 'eventsphere_test' ? describe : describe.skip
suite('event history with MongoDB', () => {
  const userId = new mongoose.Types.ObjectId()
  const otherId = new mongoose.Types.ObjectId()
  const ids = []
  const registrationIds = []
  const token = jwt.sign({ sid: 'history-test' }, env.jwtSecret, {
    subject: String(userId),
    issuer: 'eventsphere-api',
    audience: 'eventsphere-web',
    expiresIn: '5m',
  })
  beforeAll(async () => {
    if (!(await connectDatabase())) throw new Error('Test database unavailable')
  }, 30000)
  afterAll(async () => {
    vi.restoreAllMocks()
    if (mongoose.connection.readyState === 1) {
      await EventRegistration.deleteMany({ _id: { $in: registrationIds } })
      await Expo.deleteMany({ _id: { $in: ids } })
    }
    await disconnectDatabase()
  }, 30000)
  it('returns only ended events belonging to the attendee and excludes cancelled participation', async () => {
    const today = historyCutoff()
    const day = 86400000
    const base = {
      organizerId: new mongoose.Types.ObjectId(),
      description: 'Temporary history test',
      category: 'Test',
      venue: 'Test venue',
      city: 'Karachi',
      status: 'published',
    }
    const records = []
    for (const [title, offset] of [
      ['Past', -2],
      ['Today', 0],
      ['Future', 2],
      ['Other attendee', -1],
      ['Cancelled registration', -1],
    ]) {
      const endDate = new Date(today.getTime() + offset * day)
      const expo = await Expo.create({
        ...base,
        title,
        status: offset < 0 ? 'completed' : 'published',
        slug: `history-test-${randomUUID()}`,
        startDate: endDate,
        endDate,
      })
      ids.push(expo._id)
      records.push(expo)
    }
    for (const [index, attendeeId, status] of [
      [0, userId, 'confirmed'],
      [1, userId, 'confirmed'],
      [2, userId, 'confirmed'],
      [3, otherId, 'confirmed'],
      [4, userId, 'cancelled'],
    ]) {
      const registration = await EventRegistration.create({
        expoId: records[index]._id,
        attendeeId,
        status,
        registrationNumber: `TEST-${randomUUID()}`,
      })
      registrationIds.push(registration._id)
    }
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
    const response = await request(createApp())
      .get('/api/v1/history/events')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(response.body.data.map((item) => item.title)).toEqual(['Past'])
    expect(response.body.pagination.total).toBe(1)
  }, 120000)
})
