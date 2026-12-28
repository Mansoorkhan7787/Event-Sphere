import { afterEach, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'

afterEach(() => vi.restoreAllMocks())

it('scopes application search, status, and pagination to the requested expo', async () => {
  const userId = '507f1f77bcf86cd799439011'
  const expoId = '507f1f77bcf86cd799439012'
  const token = jwt.sign({ sid: 'test' }, env.jwtSecret, { subject: userId, issuer: 'eventsphere-api', audience: 'eventsphere-web', expiresIn: '5m' })
  vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'admin', isActive: true })
  const query = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([]) }
  const find = vi.spyOn(ExhibitorApplication, 'find').mockReturnValue(query)
  const count = vi.spyOn(ExhibitorApplication, 'countDocuments').mockResolvedValue(0)
  const response = await request(createApp()).get(`/api/v1/applications?expoId=${expoId}&status=approved&search=company&page=2&limit=10`).set('Authorization', `Bearer ${token}`)
  expect(response.status).toBe(200)
  expect(find.mock.calls[0][0]).toEqual(expect.objectContaining({ expoId, status: 'approved', $or: expect.any(Array) }))
  expect(count).toHaveBeenCalledWith(find.mock.calls[0][0])
  expect(query.skip).toHaveBeenCalledWith(10)
})
