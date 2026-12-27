import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { Booth } from '../src/models/Booth.js'
import { Product } from '../src/models/Product.js'
const userId = '507f1f77bcf86cd799439011'
const profileId = '507f1f77bcf86cd799439012'
const boothId = '507f1f77bcf86cd799439013'
const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
  subject: userId,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())
describe('exhibitor booth ownership', () => {
  it('rejects a product assigned to another company booth', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: profileId }),
    })
    const booth = vi.spyOn(Booth, 'exists').mockResolvedValue(null)
    const create = vi.spyOn(Product, 'create')
    const response = await request(createApp())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Product', description: 'Description', boothId })
    expect(response.status).toBe(403)
    expect(booth).toHaveBeenCalledWith({
      _id: boothId,
      allocatedExhibitorId: profileId,
      status: 'allocated',
    })
    expect(create).not.toHaveBeenCalled()
  })
})
