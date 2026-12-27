import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'

const app = createApp()
const token = jwt.sign({ role: 'attendee', sid: 'test-session' }, env.jwtSecret, {
  subject: '507f1f77bcf86cd799439011',
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())

describe('admin account listing', () => {
  it('returns role-filtered account data and totals to admin', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      role: 'admin',
      isActive: true,
    })
    const data = [
      { id: '123', fullName: 'A User', email: 'a@example.test', role: 'attendee', isActive: true },
    ]
    const chain = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue(data),
    }
    const find = vi.spyOn(User, 'find').mockReturnValue(chain)
    vi.spyOn(User, 'countDocuments').mockResolvedValue(1)
    const response = await request(app)
      .get('/api/v1/users?role=attendee&limit=5')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith({ role: 'attendee' })
    expect(chain.select).toHaveBeenCalledWith('fullName email role isActive createdAt')
    expect(response.body.data[0]).toMatchObject(data[0])
    expect(response.body.pagination.total).toBe(1)
  })
  it('blocks non-admin users before querying account data', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      role: 'attendee',
      isActive: true,
    })
    const find = vi.spyOn(User, 'find')
    const response = await request(app)
      .get('/api/v1/users?role=exhibitor')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(403)
    expect(find).not.toHaveBeenCalled()
  })
  it('requires authentication', async () => {
    const response = await request(app).get('/api/v1/users?role=attendee')
    expect(response.status).toBe(401)
  })
})
