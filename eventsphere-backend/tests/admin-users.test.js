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
  it('filters by the account referenced by a notification', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    const chain = { select: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([]) }
    const find = vi.spyOn(User, 'find').mockReturnValue(chain)
    vi.spyOn(User, 'countDocuments').mockResolvedValue(0)
    const accountId = '507f1f77bcf86cd799439012'
    const response = await request(app).get(`/api/v1/users?role=exhibitor&accountId=${accountId}`).set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith({ role: 'exhibitor', _id: accountId })
  })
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

describe('admin account deletion', () => {
  const accountId = '507f1f77bcf86cd799439012'

  it('allows an admin to delete only an attendee or exhibitor account', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    const remove = vi.spyOn(User, 'findOneAndDelete').mockResolvedValue({ _id: accountId })
    const response = await request(app).delete(`/api/v1/users/${accountId}`).set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(remove).toHaveBeenCalledWith({ _id: accountId, role: { $in: ['attendee', 'exhibitor'] } })
  })

  it('does not allow an attendee to delete an account', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'attendee', isActive: true })
    const remove = vi.spyOn(User, 'findOneAndDelete')
    const response = await request(app).delete(`/api/v1/users/${accountId}`).set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(403)
    expect(remove).not.toHaveBeenCalled()
  })

  it('returns not found for an admin or missing account', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ role: 'admin', isActive: true })
    vi.spyOn(User, 'findOneAndDelete').mockResolvedValue(null)
    const response = await request(app).delete(`/api/v1/users/${accountId}`).set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(404)
  })
})
