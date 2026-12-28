import { afterEach, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { Expo } from '../src/models/Expo.js'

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

it('returns the expo name on an exhibitor’s own application list and detail', async () => {
  const userId = '507f1f77bcf86cd799439011'
  const expoId = '507f1f77bcf86cd799439012'
  const exhibitorId = '507f1f77bcf86cd799439013'
  const applicationId = '507f1f77bcf86cd799439014'
  const token = jwt.sign({ sid: 'test' }, env.jwtSecret, { subject: userId, issuer: 'eventsphere-api', audience: 'eventsphere-web', expiresIn: '5m' })
  vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
  vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({ select: vi.fn().mockResolvedValue({ _id: exhibitorId }) })
  const item = { _id: applicationId, expoId, exhibitorId, toJSON: () => ({ id: applicationId, expoId, exhibitorId }) }
  const chain = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([item]) }
  const find = vi.spyOn(ExhibitorApplication, 'find').mockReturnValue(chain)
  vi.spyOn(ExhibitorApplication, 'countDocuments').mockResolvedValue(1)
  const findOne = vi.spyOn(ExhibitorApplication, 'findOne').mockResolvedValue(item)
  vi.spyOn(Expo, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([{ _id: expoId, title: 'Technology Expo' }]) })
  vi.spyOn(Expo, 'findById').mockReturnValue({ select: vi.fn().mockResolvedValue({ title: 'Technology Expo' }) })
  const app = createApp()
  const list = await request(app).get('/api/v1/applications').set('Authorization', `Bearer ${token}`)
  expect(list.status).toBe(200)
  expect(list.body.data[0].expoTitle).toBe('Technology Expo')
  expect(find.mock.calls[0][0]).toEqual(expect.objectContaining({ exhibitorId }))
  const detail = await request(app).get(`/api/v1/applications/${applicationId}`).set('Authorization', `Bearer ${token}`)
  expect(detail.status).toBe(200)
  expect(detail.body.data.expoTitle).toBe('Technology Expo')
  expect(findOne.mock.calls[0][0]).toEqual(expect.objectContaining({ exhibitorId }))
})
