import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { UploadedFile } from '../src/models/Technical.js'

const app = createApp()
const userId = '507f1f77bcf86cd799439011'
const fileId = '507f1f77bcf86cd799439012'
const token = jwt.sign({ role: 'attendee', sid: 'test-session' }, env.jwtSecret, {
  subject: userId,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
const auth = () =>
  vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'attendee', isActive: true })
afterEach(() => vi.restoreAllMocks())

describe('profile photos', () => {
  it.each([
    ['photo.png', 'image/png', '89504e470d0a1a0a0102'],
    ['photo.jpg', 'image/jpeg', 'ffd8ff0102'],
    ['photo.jpeg', 'image/jpeg', 'ffd8ff0102'],
    ['photo.webp', 'image/webp', '524946460400000057454250'],
  ])('stores %s in MongoDB', async (name, type, hex) => {
    auth()
    const create = vi
      .spyOn(UploadedFile, 'create')
      .mockResolvedValue({ id: fileId, save: vi.fn().mockResolvedValue() })
    const response = await request(app)
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${token}`)
      .field('category', 'avatar')
      .attach('file', Buffer.from(hex, 'hex'), { filename: name, contentType: type })
    expect(response.status).toBe(201)
    expect(response.body.data.url).toBe(`/api/v1/uploads/${fileId}`)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ownerId: userId,
        storageProvider: 'mongodb',
        data: Buffer.from(hex, 'hex'),
      }),
    )
  })
  it('rejects a disguised non-image file', async () => {
    auth()
    const create = vi.spyOn(UploadedFile, 'create')
    const response = await request(app)
      .post('/api/v1/uploads')
      .set('Authorization', `Bearer ${token}`)
      .field('category', 'avatar')
      .attach('file', Buffer.from('%PDF-1.7'), { filename: 'photo.png', contentType: 'image/png' })
    expect(response.status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })
  it('does not allow another user photo to be assigned', async () => {
    auth()
    vi.spyOn(UploadedFile, 'exists').mockResolvedValue(null)
    const response = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: `/api/v1/uploads/${fileId}` })
    expect(response.status).toBe(400)
  })
  it('serves stored photo bytes with their image content type', async () => {
    const data = Buffer.from('89504e470d0a1a0a0102', 'hex')
    vi.spyOn(UploadedFile, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue({
        isPublic: true,
        storageProvider: 'mongodb',
        mimeType: 'image/png',
        data,
      }),
    })
    const response = await request(app).get(`/api/v1/uploads/${fileId}`)
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toMatch(/image\/png/)
    expect(response.body).toEqual(data)
  })
})
