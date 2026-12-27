import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { Notification } from '../src/models/Notification.js'

const app = createApp()
const userId = '507f1f77bcf86cd799439011'
const token = jwt.sign({ role: 'attendee', sid: 'test-session' }, env.jwtSecret, {
  subject: userId,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())

describe('notification pagination', () => {
  it('returns an accurate unread count beyond the list limit for the authenticated user', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
    const chain = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([{ title: 'Update', isRead: false }]),
    }
    const find = vi.spyOn(Notification, 'find').mockReturnValue(chain)
    const count = vi
      .spyOn(Notification, 'countDocuments')
      .mockResolvedValueOnce(153)
      .mockResolvedValueOnce(127)
    const result = await request(app)
      .get('/api/v1/notifications?page=2&limit=20')
      .set('Authorization', `Bearer ${token}`)
    expect(result.status).toBe(200)
    expect(result.body.pagination).toMatchObject({
      page: 2,
      total: 153,
      pages: 8,
      unreadCount: 127,
    })
    expect(find).toHaveBeenCalledWith({ userId })
    expect(count).toHaveBeenCalledWith({ userId, isRead: false })
    expect(chain.skip).toHaveBeenCalledWith(20)
  })
  it('filters unread notifications on the server', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
    const chain = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    }
    const find = vi.spyOn(Notification, 'find').mockReturnValue(chain)
    vi.spyOn(Notification, 'countDocuments').mockResolvedValue(0)
    const result = await request(app)
      .get('/api/v1/notifications?filter=unread')
      .set('Authorization', `Bearer ${token}`)
    expect(result.status).toBe(200)
    expect(find).toHaveBeenCalledWith({ userId, isRead: false })
  })
})
