import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { Expo } from '../src/models/Expo.js'
import { Session } from '../src/models/Session.js'
import { scheduledSessionStatus } from '../src/services/sessionStatusService.js'
import { assertNoSessionOverlap } from '../src/services/sessionSchedule.js'

vi.mock('../src/services/boothReservationLock.js', () => ({ withBoothReservationLock: (_expo, _key, action) => action() }))

const expoId = '507f1f77bcf86cd799439012'
const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
  subject: '507f1f77bcf86cd799439011', issuer: 'eventsphere-api', audience: 'eventsphere-web', expiresIn: '5m',
})
const payload = { expoId, title: 'Workshop', description: 'Details', sessionType: 'workshop', location: 'Hall A', capacity: 20 }
const app = createApp()
afterEach(() => vi.restoreAllMocks())

describe('session scheduling', () => {
  it('calculates status from time while preserving cancellation', () => {
    const session = { startTime: '2099-12-29T09:00:00Z', endTime: '2099-12-29T10:00:00Z' }
    expect(scheduledSessionStatus(session, new Date('2099-12-29T08:59:00Z'))).toBe('scheduled')
    expect(scheduledSessionStatus(session, new Date('2099-12-29T09:00:00Z'))).toBe('ongoing')
    expect(scheduledSessionStatus(session, new Date('2099-12-29T10:00:00Z'))).toBe('completed')
    expect(scheduledSessionStatus({ ...session, status: 'cancelled' }, new Date('2099-12-29T09:30:00Z'))).toBe('cancelled')
  })
  it('rejects past dates and dates outside the expo, and accepts dates within it', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    vi.spyOn(Expo, 'exists').mockResolvedValue({ _id: expoId })
    vi.spyOn(Expo, 'findById').mockResolvedValue({ startDate: new Date('2099-12-29'), endDate: new Date('2099-12-31'), timeZone: 'Asia/Karachi' })
    vi.spyOn(Session, 'exists').mockResolvedValue(null)
    const create = vi.spyOn(Session, 'create').mockImplementation(async (body) => ({ ...body, id: 'session' }))
    const post = (startTime, endTime) => request(app).post('/api/v1/sessions').set('Authorization', `Bearer ${token}`).send({ ...payload, startTime, endTime, status: 'completed' })
    expect((await post('2000-01-01T09:00:00Z', '2000-01-01T10:00:00Z')).status).toBe(400)
    expect((await post('2099-12-28T09:00:00Z', '2099-12-28T10:00:00Z')).status).toBe(400)
    expect((await post('2099-12-31T18:00:00Z', '2100-01-01T01:00:00Z')).status).toBe(400)
    expect((await post('2099-12-29T09:00:00Z', '2099-12-29T10:00:00Z')).status).toBe(201)
    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0][0].status).toBe('scheduled')
  })
  it('rejects overlapping sessions and permits a session starting when another ends', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    vi.spyOn(Expo, 'exists').mockResolvedValue({ _id: expoId })
    vi.spyOn(Expo, 'findById').mockResolvedValue({ startDate: new Date('2099-12-29'), endDate: new Date('2099-12-31'), timeZone: 'Asia/Karachi' })
    const existingStart = new Date('2099-12-29T09:00:00Z')
    const existingEnd = new Date('2099-12-29T10:00:00Z')
    const lookup = vi.spyOn(Session, 'exists').mockImplementation(async (filter) => existingStart < filter.startTime.$lt && existingEnd > filter.endTime.$gt ? { _id: 'existing' } : null)
    const create = vi.spyOn(Session, 'create').mockImplementation(async (body) => ({ ...body, id: 'session' }))
    const post = (startTime, endTime) => request(app).post('/api/v1/sessions').set('Authorization', `Bearer ${token}`).send({ ...payload, startTime, endTime })
    const overlap = await post('2099-12-29T09:30:00Z', '2099-12-29T10:30:00Z')
    expect(overlap.status).toBe(409)
    expect(overlap.body.code).toBe('SESSION_TIME_CONFLICT')
    expect(overlap.body.message).toMatch(/already scheduled/)
    expect((await post('2099-12-29T10:00:00Z', '2099-12-29T11:00:00Z')).status).toBe(201)
    expect(create).toHaveBeenCalledTimes(1)
    expect(lookup.mock.calls[0][0]).toMatchObject({ expoId, status: { $ne: 'cancelled' } })
  })
  it('excludes the current session while editing and ignores cancelled sessions', async () => {
    const exists = vi.spyOn(Session, 'exists').mockResolvedValue(null)
    const session = { expoId, startTime: '2099-12-29T09:00:00Z', endTime: '2099-12-29T10:00:00Z', status: 'scheduled' }
    await assertNoSessionOverlap(session, 'session-id')
    expect(exists.mock.calls[0][0]._id).toEqual({ $ne: 'session-id' })
    await assertNoSessionOverlap({ ...session, status: 'cancelled' })
    expect(exists).toHaveBeenCalledTimes(1)
  })
  it('rejects moving an existing session into another session time', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    vi.spyOn(Expo, 'findById').mockResolvedValue({ startDate: new Date('2099-12-29'), endDate: new Date('2099-12-31'), timeZone: 'Asia/Karachi' })
    const old = { expoId, startTime: new Date('2099-12-29T11:00:00Z'), endTime: new Date('2099-12-29T12:00:00Z'), status: 'scheduled' }
    vi.spyOn(Session, 'findById').mockResolvedValue({ ...old, toObject: () => old })
    const lookup = vi.spyOn(Session, 'exists').mockResolvedValue({ _id: 'other' })
    const update = vi.spyOn(Session, 'findByIdAndUpdate')
    const response = await request(app).patch('/api/v1/sessions/507f1f77bcf86cd799439013').set('Authorization', `Bearer ${token}`).send({ startTime: '2099-12-29T09:30:00Z', endTime: '2099-12-29T10:30:00Z' })
    expect(response.status).toBe(409)
    expect(response.body.code).toBe('SESSION_TIME_CONFLICT')
    expect(lookup.mock.calls[0][0]._id).toEqual({ $ne: '507f1f77bcf86cd799439013' })
    expect(update).not.toHaveBeenCalled()
  })
})
