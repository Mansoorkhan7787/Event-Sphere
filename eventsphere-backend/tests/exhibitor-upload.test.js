import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { UploadedFile } from '../src/models/Technical.js'
import { submitApplication } from '../src/controllers/workflowController.js'

const app = createApp()
const userId = '507f1f77bcf86cd799439011'
const fileId = '507f1f77bcf86cd799439012'
const token = jwt.sign({ role: 'exhibitor', sid: 'test-session' }, env.jwtSecret, { subject: userId, issuer: 'eventsphere-api', audience: 'eventsphere-web', expiresIn: '5m' })
const auth = () => vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'exhibitor', isActive: true })
afterEach(() => vi.restoreAllMocks())

describe('exhibitor uploads', () => {
  it('stores a verified expo cover persistently for an admin', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'admin', isActive: true })
    const create = vi.spyOn(UploadedFile, 'create').mockResolvedValue({ id: fileId, save: vi.fn().mockResolvedValue() })
    const bytes = Buffer.from('89504e470d0a1a0a0102', 'hex')
    const response = await request(app).post('/api/v1/uploads').set('Authorization', `Bearer ${token}`).field('category', 'expoCover').attach('file', bytes, { filename: 'expo.png', contentType: 'image/png' })
    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ category: 'expoCover', storageProvider: 'mongodb', data: bytes, isPublic: true }))
  })
  it('does not allow an exhibitor to upload an expo cover', async () => {
    auth()
    const response = await request(app).post('/api/v1/uploads').set('Authorization', `Bearer ${token}`).field('category', 'expoCover').attach('file', Buffer.from('89504e470d0a1a0a0102', 'hex'), { filename: 'expo.png', contentType: 'image/png' })
    expect(response.status).toBe(403)
  })
  it('rejects a logo that does not belong to the applicant', async () => {
    vi.spyOn(UploadedFile, 'exists').mockResolvedValue(null)
    const next = vi.fn()
    await submitApplication({ auth: { userId }, body: { companyDetails: { companyName: 'Demo', logoUrl: `/api/v1/uploads/${fileId}` }, productsDescription: 'Services' } }, {}, next)
    expect(next.mock.calls[0][0].statusCode).toBe(403)
  })

  it('blocks exhibitor booth selection and release', async () => {
    auth()
    expect((await request(app).post('/api/v1/booth-reservations/reserve').set('Authorization', `Bearer ${token}`).send({})).status).toBe(403)
    expect((await request(app).patch(`/api/v1/booth-reservations/${fileId}/release`).set('Authorization', `Bearer ${token}`)).status).toBe(403)
  })
  it.each([
    ['companyLogo', 'logo.png', 'image/png', Buffer.from('89504e470d0a1a0a0102', 'hex'), true],
    ['applicationDocument', 'application.pdf', 'application/pdf', Buffer.from('%PDF-1.7 test'), false],
  ])('stores %s persistently in MongoDB', async (category, filename, mime, bytes, isPublic) => {
    auth()
    const create = vi.spyOn(UploadedFile, 'create').mockResolvedValue({ id: fileId, save: vi.fn().mockResolvedValue() })
    const response = await request(app).post('/api/v1/uploads').set('Authorization', `Bearer ${token}`).field('category', category).attach('file', bytes, { filename, contentType: mime })
    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: userId, storageProvider: 'mongodb', category, data: bytes, isPublic }))
  })
  it('rejects files with a misleading PDF content type', async () => {
    auth()
    const create = vi.spyOn(UploadedFile, 'create')
    const response = await request(app).post('/api/v1/uploads').set('Authorization', `Bearer ${token}`).field('category', 'applicationDocument').attach('file', Buffer.from('not a pdf'), { filename: 'fake.pdf', contentType: 'application/pdf' })
    expect(response.status).toBe(400)
    expect(create).not.toHaveBeenCalled()
  })
  it('denies anonymous access to private documents', async () => {
    vi.spyOn(UploadedFile, 'findById').mockReturnValue({ select: vi.fn().mockResolvedValue({ ownerId: userId, isPublic: false, storageProvider: 'mongodb', mimeType: 'application/pdf', data: Buffer.from('%PDF-test') }) })
    expect((await request(app).get(`/api/v1/uploads/${fileId}`)).status).toBe(403)
  })
  it('sends private documents with no-store caching for their owner', async () => {
    auth()
    vi.spyOn(UploadedFile, 'findById').mockReturnValue({ select: vi.fn().mockResolvedValue({ ownerId: userId, isPublic: false, storageProvider: 'mongodb', mimeType: 'application/pdf', data: Buffer.from('%PDF-test') }) })
    const response = await request(app).get(`/api/v1/uploads/${fileId}`).set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('private, no-store')
  })
})
