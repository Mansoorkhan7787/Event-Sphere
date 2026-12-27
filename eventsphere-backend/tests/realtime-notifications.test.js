import { afterEach, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { Notification } from '../src/models/Notification.js'

afterEach(() => vi.restoreAllMocks())

it('signals notification read only to the authenticated user room', async () => {
  const app = createApp()
  const userId = '507f1f77bcf86cd799439011'
  const notificationId = '507f1f77bcf86cd799439012'
  const token = jwt.sign({ role: 'attendee', sid: 'test-session' }, env.jwtSecret, {
    subject: userId,
    issuer: 'eventsphere-api',
    audience: 'eventsphere-web',
    expiresIn: '5m',
  })
  vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
  const update = vi
    .spyOn(Notification, 'findOneAndUpdate')
    .mockResolvedValue({ id: notificationId, isRead: true })
  const emit = vi.fn()
  const to = vi.fn(() => ({ emit }))
  app.set('io', { to })
  const response = await request(app)
    .patch(`/api/v1/notifications/${notificationId}/read`)
    .set('Authorization', `Bearer ${token}`)
  expect(response.status).toBe(200)
  expect(update).toHaveBeenCalledWith(
    { _id: notificationId, userId },
    expect.any(Object),
    expect.any(Object),
  )
  expect(to).toHaveBeenCalledWith(`user:${userId}`)
  expect(emit).toHaveBeenCalledWith('notification:changed')
})
