import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { Product } from '../src/models/Product.js'
import { Booth } from '../src/models/Booth.js'
import { BoothReservation } from '../src/models/BoothReservation.js'
import { resourceSearch } from '../src/utils/resourceSearch.js'

const userId = '507f1f77bcf86cd799439011'
const exhibitorId = '507f1f77bcf86cd799439012'
const boothId = '507f1f77bcf86cd799439013'
const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
  subject: userId,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
const chain = () => ({
  sort: vi.fn().mockReturnThis(),
  skip: vi.fn().mockReturnThis(),
  limit: vi.fn().mockResolvedValue([]),
})
afterEach(() => vi.restoreAllMocks())

describe('dashboard filters', () => {
  it('includes the assigned company name for allocated booths in the admin list', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'admin', isActive: true })
    const assigned = { boothNumber: 'A1', status: 'allocated', allocatedExhibitorId: exhibitorId }
    const available = { boothNumber: 'A2', status: 'available' }
    const data = [assigned, available].map((item) => ({ ...item, toJSON: () => item }))
    const query = chain()
    query.limit.mockResolvedValue(data)
    vi.spyOn(Booth, 'find').mockReturnValue(query)
    vi.spyOn(Booth, 'countDocuments').mockResolvedValue(2)
    vi.spyOn(ExhibitorProfile, 'find').mockReturnValue({
      select: vi.fn().mockResolvedValue([{ _id: exhibitorId, companyName: 'Example Company' }]),
    })
    const response = await request(createApp()).get('/api/v1/booths').set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(response.body.data[0].exhibitorName).toBe('Example Company')
    expect(response.body.data[1].exhibitorName).toBeNull()
  })
  it.each(['Expo', 'ExhibitorApplication', 'Booth', 'Product', 'Staff', 'EventRegistration'])(
    'escapes search terms for %s without using a text index',
    (model) => {
      const clauses = resourceSearch(model, 'a.*')
      expect(clauses[0][Object.keys(clauses[0])[0]].$regex).toBe('a\\.\\*')
      expect(resourceSearch(model, '  ')).toBeNull()
    },
  )
  it('combines exhibitor ownership, publication status and search before pagination', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: exhibitorId }),
    })
    const query = chain()
    const find = vi.spyOn(Product, 'find').mockReturnValue(query)
    vi.spyOn(Product, 'countDocuments').mockResolvedValue(0)
    const response = await request(createApp())
      .get('/api/v1/products?search=widget&isPublished=false&page=2&limit=10')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(find.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        exhibitorId,
        isPublished: 'false',
        $or: expect.arrayContaining([{ name: { $regex: 'widget', $options: 'i' } }]),
      }),
    )
    expect(query.skip).toHaveBeenCalledWith(10)
  })
  it('filters and pages owned booth reservations with booth search', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: exhibitorId }),
    })
    vi.spyOn(Booth, 'find').mockReturnValue({ distinct: vi.fn().mockResolvedValue([boothId]) })
    const query = { ...chain(), populate: vi.fn().mockReturnThis() }
    const find = vi.spyOn(BoothReservation, 'find').mockReturnValue(query)
    vi.spyOn(BoothReservation, 'countDocuments').mockResolvedValue(12)
    const response = await request(createApp())
      .get('/api/v1/booths/mine?search=A1&status=confirmed&page=2&limit=10')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(find.mock.calls[0][0]).toEqual(expect.objectContaining({
      exhibitorId,
      status: { $in: ['confirmed'] },
      boothId: { $in: [boothId] },
    }))
    expect(query.skip).toHaveBeenCalledWith(10)
    expect(response.body.pagination).toEqual({ page: 2, limit: 10, total: 12, pages: 2 })
  })
})
