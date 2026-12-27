import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { Expo } from '../src/models/Expo.js'
import { Product } from '../src/models/Product.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { User } from '../src/models/User.js'
import { env } from '../src/config/env.js'

afterEach(() => vi.restoreAllMocks())
const mockFind = (Model) => {
  const chain = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
  }
  const find = vi.spyOn(Model, 'find').mockReturnValue(chain)
  vi.spyOn(Model, 'countDocuments').mockResolvedValue(0)
  return find
}

describe('public listings', () => {
  it('searches registered accounts across pages and filters their status', async () => {
    const userId = '507f1f77bcf86cd799439011'
    const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
      subject: userId,
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
      expiresIn: '5m',
    })
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'admin', isActive: true })
    const chain = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    }
    const find = vi.spyOn(User, 'find').mockReturnValue(chain)
    vi.spyOn(User, 'countDocuments').mockResolvedValue(0)
    const response = await request(createApp())
      .get('/api/v1/users?role=attendee&status=inactive&search=a.*&page=2')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(find.mock.calls[0][0]).toEqual(
      expect.objectContaining({ role: 'attendee', isActive: false }),
    )
    expect(find.mock.calls[0][0].$or[0].fullName.$regex).toBe('a\\.\\*')
    expect(response.body.pagination.page).toBe(2)
  })
  it('never exposes draft expos to guests, even when a draft filter is requested', async () => {
    const find = mockFind(Expo)
    const response = await request(createApp()).get('/api/v1/events?status=draft')
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ status: { $in: ['published', 'ongoing', 'completed'] } }),
    )
  })
  it('only exposes published products to guests', async () => {
    const find = mockFind(Product)
    const response = await request(createApp()).get('/api/v1/products?isPublished=false')
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ isPublished: true }))
  })
  it('returns empty owned listings for a new exhibitor without a profile', async () => {
    const userId = '507f1f77bcf86cd799439011'
    const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
      subject: userId,
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
      expiresIn: '5m',
    })
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    })
    const productFind = mockFind(Product)
    const applicationFind = mockFind(ExhibitorApplication)
    const app = createApp()
    const products = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
    const applications = await request(app)
      .get('/api/v1/applications')
      .set('Authorization', `Bearer ${token}`)
    expect(products.status).toBe(200)
    expect(applications.status).toBe(200)
    expect(productFind).toHaveBeenCalledWith(expect.objectContaining({ exhibitorId: { $in: [] } }))
    expect(applicationFind).toHaveBeenCalledWith(
      expect.objectContaining({ exhibitorId: { $in: [] } }),
    )
  })
})
