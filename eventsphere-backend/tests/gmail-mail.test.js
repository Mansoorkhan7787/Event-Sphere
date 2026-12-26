import { afterEach, describe, expect, it, vi } from 'vitest'

const settings = vi.hoisted(() => ({
  mailTransport: 'gmail-api',
  smtp: { host: '', user: '', password: '', from: 'Sender <sender@example.test>' },
  gmail: { clientId: 'client-id', clientSecret: 'client-secret', refreshToken: 'refresh-token' },
  frontendUrl: 'https://example.test',
}))
vi.mock('../src/config/env.js', () => ({ env: settings }))
vi.mock('../src/config/logger.js', () => ({ logger: { warn: vi.fn() } }))
import { isMailConfigured, sendMail } from '../src/services/mailService.js'

afterEach(() => { vi.unstubAllGlobals(); settings.gmail.refreshToken = 'refresh-token' })

describe('Gmail API mail delivery', () => {
  it('creates an authenticated Gmail message over HTTPS', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'temporary-access' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'message-id' }) })
    vi.stubGlobal('fetch', fetchMock)
    const result = await sendMail({ to: 'recipient@example.test', subject: 'Reset password', text: 'Reset link' })
    expect(result).toEqual({ delivered: true, messageId: 'message-id' })
    expect(fetchMock.mock.calls[0][0]).toBe('https://oauth2.googleapis.com/token')
    expect(fetchMock.mock.calls[1][0]).toBe('https://gmail.googleapis.com/gmail/v1/users/me/messages/send')
    const raw = JSON.parse(fetchMock.mock.calls[1][1].body).raw
    const mime = Buffer.from(raw, 'base64url').toString()
    expect(mime).toContain('recipient@example.test')
    expect(mime).toContain('Reset link')
  })
  it('reports missing credentials without trying to send', async () => {
    settings.gmail.refreshToken = ''
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect(isMailConfigured()).toBe(false)
    expect(await sendMail({ to: 'recipient@example.test', subject: 'Reset', text: 'Text' })).toEqual({ delivered: false, reason: 'MAIL_NOT_CONFIGURED' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('rejects a failed Google token refresh without sending the email', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false })
    vi.stubGlobal('fetch', fetchMock)
    await expect(sendMail({ to: 'recipient@example.test', subject: 'Reset', text: 'Text' })).rejects.toThrow('Gmail authorization failed')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
