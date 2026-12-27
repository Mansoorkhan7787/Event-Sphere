import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { AuthSession } from '../src/models/Technical.js'

const suite =
  env.isTest && env.mongodbUri && env.dbName !== 'eventsphere_db' ? describe : describe.skip
suite('registration persistence', () => {
  const users = []
  const registered = {}
  const agents = {}
  const app = createApp()
  beforeAll(async () => {
    if (!(await connectDatabase())) throw new Error('Test database is unavailable')
  }, 30000)
  afterAll(async () => {
    if (users.length) {
      await AuthSession.deleteMany({ userId: { $in: users } })
      await User.deleteMany({ _id: { $in: users } })
    }
    await disconnectDatabase()
  }, 30000)
  it.each(['attendee', 'exhibitor'])(
    'registers and authenticates a new %s',
    async (role) => {
      const agent = request.agent(app)
      agents[role] = agent
      const email = `${role}-${randomUUID()}@example.test`
      const result = await agent.post('/api/v1/auth/register').send({
        fullName: 'Registration Test User',
        email,
        password: 'ValidPass123',
        role,
        consent: true,
      })
      if (result.body.data?.user?.id) {
        users.push(result.body.data.user.id)
        registered[role] = { id: result.body.data.user.id, email }
      }
      expect(result.status).toBe(201)
      expect(result.body.data.user.role).toBe(role)
      expect((await User.findById(result.body.data.user.id)).email).toBe(email)
      const me = await agent.get('/api/v1/auth/me')
      expect(me.status).toBe(200)
      expect(me.body.data.role).toBe(role)
    },
    30000,
  )
  it('shows registered accounts only to administrators', async () => {
    const email = `admin-${randomUUID()}@example.test`
    const password = 'AdminPass123'
    const admin = await User.create({
      fullName: 'Test Admin',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
    })
    users.push(admin.id)
    const agent = request.agent(app)
    expect((await agent.post('/api/v1/auth/login').send({ email, password })).status).toBe(200)
    for (const role of ['attendee', 'exhibitor']) {
      const response = await agent.get('/api/v1/users').query({ role, limit: 100 })
      expect(response.status).toBe(200)
      expect(response.body.pagination.total).toBeGreaterThanOrEqual(1)
      const user = response.body.data.find((item) => item.id === registered[role].id)
      expect(user).toMatchObject({ email: registered[role].email, role })
      expect(user).not.toHaveProperty('passwordHash')
      expect((await agents[role].get('/api/v1/users').query({ role })).status).toBe(403)
    }
    expect((await request(app).get('/api/v1/users').query({ role: 'attendee' })).status).toBe(401)
  }, 30000)
})
