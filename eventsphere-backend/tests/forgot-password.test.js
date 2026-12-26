import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { User } from '../src/models/User.js'
import { PasswordResetToken } from '../src/models/Technical.js'

const mail = vi.hoisted(() => ({ send: vi.fn(), configured: vi.fn(() => true) }))
vi.mock('../src/services/mailService.js', () => ({ isMailConfigured: mail.configured, sendPasswordResetMail: mail.send }))
afterEach(() => { vi.restoreAllMocks(); mail.send.mockReset() })

describe('forgot password response', () => {
  it('reports unavailable email configuration before looking up an account', async () => {
    mail.configured.mockReturnValueOnce(false)
    const lookup = vi.spyOn(User, 'findOne')
    const response = await request(createApp()).post('/api/v1/auth/forgot-password').send({ email: 'person@example.test' })
    expect(response.status).toBe(503)
    expect(response.body.code).toBe('PASSWORD_RESET_UNAVAILABLE')
    expect(lookup).not.toHaveBeenCalled()
  })

  it('uses the same public response for unknown accounts and delivery failures', async () => {
    const lookup = vi.spyOn(User, 'findOne').mockResolvedValueOnce(null).mockResolvedValueOnce({ _id: '507f1f77bcf86cd799439011', email: 'person@example.test' })
    vi.spyOn(PasswordResetToken, 'updateMany').mockResolvedValue({ acknowledged: true })
    vi.spyOn(PasswordResetToken, 'create').mockResolvedValue({})
    mail.send.mockRejectedValue(new Error('provider unavailable'))
    const app = createApp()
    const missing = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'unknown@example.test' })
    const existing = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'person@example.test' })
    expect(missing.status).toBe(200)
    expect(existing.status).toBe(200)
    expect(missing.body.message).toBe(existing.body.message)
    expect(existing.body.data).toBeNull()
    expect(missing.body.data).toBeNull()
    expect(lookup).toHaveBeenCalledTimes(2)
    expect(mail.send).toHaveBeenCalledTimes(1)
  })
})
