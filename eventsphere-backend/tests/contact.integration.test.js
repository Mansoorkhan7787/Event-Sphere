import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { ContactInquiry } from '../src/models/ContactInquiry.js'
import { User } from '../src/models/User.js'

const suite =
  env.isTest && env.mongodbUri && env.dbName === 'eventsphere_test' ? describe : describe.skip
suite('contact inquiry persistence', () => {
  const app = createApp()
  const email = `contact-${Date.now()}@example.test`
  let admin
  beforeAll(async () => {
    if (!(await connectDatabase())) throw new Error('Test database is unavailable')
    admin = await User.create({
      fullName: 'Contact Test Admin',
      email: `admin-${email}`,
      passwordHash: 'test-only-hash',
      role: 'admin',
    })
  }, 30000)
  afterAll(async () => {
    await ContactInquiry.deleteMany({ email })
    if (admin) await User.deleteOne({ _id: admin._id })
    await disconnectDatabase()
  }, 30000)
  it('stores a public inquiry, shows it to admin and saves its resolution', async () => {
    const created = await request(app)
      .post('/api/v1/contact')
      .send({
        fullName: 'Test Visitor',
        email,
        subject: 'Technical inquiry',
        description: 'Test inquiry for persistence.',
      })
    expect(created.status).toBe(201)
    const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
      subject: admin.id,
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
      expiresIn: '5m',
    })
    const inbox = await request(app).get('/api/v1/contact').set('Authorization', `Bearer ${token}`)
    expect(inbox.status).toBe(200)
    const item = inbox.body.data.find((entry) => entry.email === email)
    expect(item).toMatchObject({ fullName: 'Test Visitor', status: 'open' })
    const resolved = await request(app)
      .patch(`/api/v1/contact/${item.id}/resolve`)
      .set('Authorization', `Bearer ${token}`)
    expect(resolved.status).toBe(200)
    expect((await ContactInquiry.findById(item.id)).status).toBe('resolved')
  }, 30000)
})
