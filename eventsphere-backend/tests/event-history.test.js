import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { Expo } from '../src/models/Expo.js'
import { EventRegistration } from '../src/models/Registrations.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { historyCutoff } from '../src/utils/eventDates.js'

vi.mock('../src/services/boothReservationLock.js', () => ({ withBoothReservationLock: (_expo, _user, action) => action() }))
const app = createApp()
const userId = '507f1f77bcf86cd799439011'
const token = jwt.sign({ role: 'attendee', sid: 'test-session' }, env.jwtSecret, {
  subject: userId,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())

describe('event history', () => {
  it('keeps an event active through its full final date in Karachi', () => {
    expect(historyCutoff(new Date('2026-12-25T18:59:59Z'), 'Asia/Karachi').toISOString()).toBe(
      '2026-12-25T00:00:00.000Z',
    )
    expect(historyCutoff(new Date('2026-12-25T19:00:00Z'), 'Asia/Karachi').toISOString()).toBe(
      '2026-12-26T00:00:00.000Z',
    )
  })
  it('limits attendee history to their own confirmed or attended registrations and ended expos', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
    const aggregate = vi
      .spyOn(EventRegistration, 'aggregate')
      .mockResolvedValue([{ data: [{ id: 'expo-1', title: 'Past Expo' }], count: [{ total: 1 }] }])
    const response = await request(app)
      .get('/api/v1/history/events?page=2&limit=12')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    const pipeline = aggregate.mock.calls[0][0]
    expect(String(pipeline[0].$match.attendeeId)).toBe(userId)
    expect(pipeline[0].$match.status.$in).toEqual(['confirmed', 'attended'])
    expect(pipeline[3].$match['expo.status']).toBe('completed')
    expect(pipeline.at(-1).$facet.data[0].$skip).toBe(12)
    expect(response.body.pagination.total).toBe(1)
  })
  it('shows completed expos to administrators and approved exhibitor participation to exhibitors', async () => {
    const user = vi
      .spyOn(User, 'findById')
      .mockResolvedValue({ _id: userId, role: 'admin', isActive: true })
    const aggregate = vi.spyOn(Expo, 'aggregate').mockResolvedValue([{ data: [], count: [] }])
    expect(
      (await request(app).get('/api/v1/history/events').set('Authorization', `Bearer ${token}`))
        .status,
    ).toBe(200)
    expect(aggregate.mock.calls[0][0][0].$match.status).toBe('completed')
    const profileId = '507f1f77bcf86cd799439013'
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({ select: vi.fn().mockResolvedValue({ _id: profileId }) })
    const applications = vi.spyOn(ExhibitorApplication, 'aggregate').mockResolvedValue([{ data: [], count: [] }])
    user.mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
    expect(
      (await request(app).get('/api/v1/history/events').set('Authorization', `Bearer ${token}`))
        .status,
    ).toBe(200)
    const pipeline = applications.mock.calls[0][0]
    expect(pipeline[0].$match).toEqual({ exhibitorId: profileId, status: 'approved' })
    expect(pipeline[3].$match['expo.status']).toBe('completed')
  })
  it('does not register attendees for an event after its final date', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
    vi.spyOn(EventRegistration, 'exists').mockResolvedValue(null)
    const find = vi.spyOn(Expo, 'findOneAndUpdate').mockResolvedValue(null)
    const response = await request(app)
      .post('/api/v1/registrations/events/507f1f77bcf86cd799439012')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(409)
    expect(find.mock.calls[0][0].endDate.$gte).toEqual(historyCutoff())
  })
})
