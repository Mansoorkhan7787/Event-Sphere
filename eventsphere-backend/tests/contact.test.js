import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { ContactInquiry } from '../src/models/ContactInquiry.js'
import { User } from '../src/models/User.js'

const app = createApp()
const id = '507f1f77bcf86cd799439011'
const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
  subject: id,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())

describe('public inquiries', () => {
  it('validates and saves a public inquiry without exposing it in the response', async () => {
    const create = vi.spyOn(ContactInquiry, 'create').mockResolvedValue({})
    const response = await request(app)
      .post('/api/v1/contact')
      .send({
        fullName: ' Test User ',
        email: 'TEST@example.com',
        subject: 'Technical inquiry',
        description: ' Please help me. ',
        status: 'resolved',
      })
    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith({
      fullName: 'Test User',
      email: 'test@example.com',
      subject: 'Technical inquiry',
      description: 'Please help me.',
    })
    expect(response.body.data).toBeNull()
  })
  it('rejects invalid input without saving', async () => {
    const create = vi.spyOn(ContactInquiry, 'create')
    const response = await request(app)
      .post('/api/v1/contact')
      .send({ fullName: 'A', email: 'invalid', subject: 'Other', description: 'Hi' })
    expect(response.status).toBe(422)
    expect(create).not.toHaveBeenCalled()
  })
  it('limits the inbox to admins', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: id, role: 'attendee', isActive: true })
    const find = vi.spyOn(ContactInquiry, 'find')
    expect(
      (await request(app).get('/api/v1/contact').set('Authorization', `Bearer ${token}`)).status,
    ).toBe(403)
    expect(find).not.toHaveBeenCalled()
  })
})
