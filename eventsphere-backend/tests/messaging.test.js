import { afterEach, describe, expect, it, vi } from 'vitest'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { User } from '../src/models/User.js'
import { Conversation, Message } from '../src/models/Messaging.js'
import { Notification } from '../src/models/Notification.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'

const sender = '507f1f77bcf86cd799439011'
const recipient = '507f1f77bcf86cd799439012'
const conversationId = '507f1f77bcf86cd799439013'
const token = jwt.sign({ sid: 'test' }, env.jwtSecret, {
  subject: sender,
  issuer: 'eventsphere-api',
  audience: 'eventsphere-web',
  expiresIn: '5m',
})
afterEach(() => vi.restoreAllMocks())

describe('message delivery', () => {
  it('lists administrators and exhibitors approved for a shared expo', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: sender, role: 'exhibitor', isActive: true })
    vi.spyOn(ExhibitorProfile, 'findOne').mockReturnValue({ select: vi.fn().mockResolvedValue({ _id: 'profile' }) })
    const distinct = vi.fn().mockResolvedValueOnce(['expo']).mockResolvedValueOnce(['peerProfile'])
    vi.spyOn(ExhibitorApplication, 'find').mockReturnValue({ distinct })
    vi.spyOn(ExhibitorProfile, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([{ userId: recipient }]) })
    const findUsers = vi.spyOn(User, 'find').mockReturnValue({ select: () => ({ sort: vi.fn().mockResolvedValue([]) }) })
    const response = await request(createApp()).get('/api/v1/conversations/recipients').set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(200)
    expect(findUsers).toHaveBeenCalledWith(expect.objectContaining({ $or: [{ role: 'admin' }, { role: 'exhibitor', _id: { $in: [recipient] } }] }))
  })
  it('stores a message, notifies its recipient and emits user-scoped updates', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: sender, role: 'attendee', isActive: true })
    vi.spyOn(Conversation, 'findById').mockResolvedValue({
      _id: conversationId,
      id: conversationId,
      participants: [sender, recipient],
      save: vi.fn().mockResolvedValue(),
    })
    const saveMessage = vi
      .spyOn(Message, 'create')
      .mockResolvedValue({ id: 'msg', content: 'Hello', senderId: sender })
    const notification = vi.spyOn(Notification, 'create').mockResolvedValue({})
    const emit = vi.fn()
    const io = { to: vi.fn(() => ({ emit })) }
    const app = createApp()
    app.set('io', io)
    const response = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: ' Hello ' })
    expect(response.status).toBe(201)
    expect(saveMessage).toHaveBeenCalledWith(
      expect.objectContaining({ content: 'Hello', senderId: sender }),
    )
    expect(notification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: recipient, type: 'message' }),
    )
    expect(io.to).toHaveBeenCalledWith(`user:${recipient}`)
    expect(emit).toHaveBeenCalledWith('notification:new', { type: 'message' })
  })
  it('does not allow a non-member to send a message', async () => {
    vi.spyOn(User, 'findById').mockResolvedValue({ _id: sender, role: 'attendee', isActive: true })
    vi.spyOn(Conversation, 'findById').mockResolvedValue({
      _id: conversationId,
      participants: [recipient],
    })
    const create = vi.spyOn(Message, 'create')
    const response = await request(createApp())
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Hello' })
    expect(response.status).toBe(403)
    expect(create).not.toHaveBeenCalled()
  })
})
