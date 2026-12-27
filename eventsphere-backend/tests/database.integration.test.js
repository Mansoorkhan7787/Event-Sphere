import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { AuthSession } from '../src/models/Technical.js'
import { Feedback } from '../src/models/Feedback.js'

const enabled = Boolean(env.mongodbUri)
const suite = enabled ? describe : describe.skip

suite('Atlas integration', () => {
  const app = createApp()
  const email = `integration-${Date.now()}@eventsphere.test`
  let userId
  let secondUserId
  let agent
  let secondAgent

  beforeAll(async () => {
    await connectDatabase()
  })
  afterAll(async () => {
    const userIds = [userId, secondUserId].filter(Boolean)
    if (userIds.length) {
      await Promise.all([
        AuthSession.deleteMany({ userId: { $in: userIds } }),
        Feedback.deleteMany({ userId: { $in: userIds } }),
      ])
    }
    await User.deleteMany({ email: { $in: [email, `second-${email}`] } })
    await disconnectDatabase()
  })

  it('registers a real attendee, creates a session and reads it back', async () => {
    agent = request.agent(app)
    const registration = await agent.post('/api/v1/auth/register').send({
      fullName: 'Integration Test User',
      email,
      password: 'IntegrationPassword!2026',
      role: 'attendee',
      consent: true,
    })
    expect(registration.status).toBe(201)
    expect(registration.headers['set-cookie']).toBeDefined()
    userId = registration.body.data.user.id
    const me = await agent.get('/api/v1/auth/me')
    expect(me.status).toBe(200)
    expect(me.body.data.email).toBe(email)
  }, 20_000)

  it('updates the authenticated profile and preferences', async () => {
    const profile = await agent
      .patch('/api/v1/users/me')
      .send({ fullName: 'Updated Integration User', phone: '+92 300 1234567', role: 'admin' })
    expect(profile.status).toBe(200)
    expect(profile.body.data.fullName).toBe('Updated Integration User')
    expect(profile.body.data.role).toBe('attendee')
    const preferences = await agent
      .patch('/api/v1/users/me/preferences')
      .send({ theme: 'dark', publicContactEnabled: true })
    expect(preferences.status).toBe(200)
    expect(preferences.body.data.preferences.theme).toBe('dark')
  }, 20_000)

  it('enforces feedback ownership and conversation eligibility', async () => {
    secondAgent = request.agent(app)
    const secondRegistration = await secondAgent.post('/api/v1/auth/register').send({
      fullName: 'Second Integration User',
      email: `second-${email}`,
      password: 'IntegrationPassword!2026',
      role: 'attendee',
      consent: true,
    })
    expect(secondRegistration.status).toBe(201)
    secondUserId = secondRegistration.body.data.user.id
    const feedback = await agent.post('/api/v1/feedback').send({
      subject: 'Integration feedback',
      category: 'technical',
      description: 'Ownership verification record.',
    })
    expect(feedback.status).toBe(201)
    expect(feedback.body.data.userId).toBe(userId)
    const hidden = await secondAgent.get(`/api/v1/feedback/${feedback.body.data.id}`)
    expect(hidden.status).toBe(404)
    const forbiddenConversation = await agent
      .post('/api/v1/conversations')
      .send({ participantId: secondUserId })
    expect(forbiddenConversation.status).toBe(403)
  }, 20_000)

  it('enforces normalized unique email addresses', async () => {
    const duplicate = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate Test User',
      email: email.toUpperCase(),
      password: 'IntegrationPassword!2026',
      role: 'attendee',
      consent: true,
    })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.code).toBe('EMAIL_ALREADY_EXISTS')
  }, 20_000)
})
