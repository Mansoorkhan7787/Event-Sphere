import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcryptjs'
import { User } from '../src/models/User.js'
import { AuthSession } from '../src/models/Technical.js'
import { loginUser } from '../src/services/authService.js'

vi.mock('../src/config/database.js', () => ({ isDatabaseReady: () => true }))

const request = { get: () => 'test browser', ip: '127.0.0.1' }
let account

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2030-01-01T00:00:00Z'))
  account = {
    _id: '507f1f77bcf86cd799439011',
    role: 'attendee',
    isActive: true,
    passwordHash: 'hash',
    failedLoginAttempts: 0,
    loginLockedUntil: null,
  }
  vi.spyOn(User, 'findOne').mockImplementation(({ email }) => ({
    select: async () => (email === 'user@example.test' ? { ...account } : null),
  }))
  vi.spyOn(bcrypt, 'compare').mockImplementation(async (password) => password === 'correct')
  vi.spyOn(User, 'findOneAndUpdate').mockImplementation((_filter, update) => {
    const now = new Date()
    const canUpdate = !account.loginLockedUntil || account.loginLockedUntil <= now
    if (Array.isArray(update))
      return {
        select: async () => {
          if (!canUpdate) return null
          account.failedLoginAttempts = account.loginLockedUntil
            ? 1
            : account.failedLoginAttempts + 1
          account.loginLockedUntil =
            account.failedLoginAttempts >= 3 ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : null
          return { ...account }
        },
      }
    if (!canUpdate) return Promise.resolve(null)
    account.failedLoginAttempts = 0
    account.loginLockedUntil = null
    return Promise.resolve({ ...account })
  })
  vi.spyOn(AuthSession, 'create').mockImplementation(async () => ({
    _id: '507f1f77bcf86cd799439012',
    save: async () => {},
  }))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('login lockout', () => {
  it('locks after three failures, blocks a correct password, and unlocks after 24 hours', async () => {
    const login = (password) => loginUser({ email: 'user@example.test', password }, request)
    await expect(login('wrong')).rejects.toMatchObject({ statusCode: 401 })
    await expect(login('wrong')).rejects.toMatchObject({ statusCode: 401 })
    await expect(login('wrong')).rejects.toMatchObject({
      statusCode: 423,
      code: 'ACCOUNT_LOCKED',
      message: expect.stringContaining('24-hour'),
    })
    await expect(login('correct')).rejects.toMatchObject({
      statusCode: 423,
      code: 'ACCOUNT_LOCKED',
    })
    vi.advanceTimersByTime(24 * 60 * 60 * 1000)
    await expect(login('correct')).resolves.toHaveProperty('accessToken')
    expect(account.failedLoginAttempts).toBe(0)
    expect(account.loginLockedUntil).toBeNull()
  })

  it('resets the failure count after a successful login', async () => {
    await expect(
      loginUser({ email: 'user@example.test', password: 'wrong' }, request),
    ).rejects.toMatchObject({ statusCode: 401 })
    await loginUser({ email: 'user@example.test', password: 'correct' }, request)
    expect(account.failedLoginAttempts).toBe(0)
  })

  it('starts a fresh attempt count when a lock has expired', async () => {
    account.failedLoginAttempts = 3
    account.loginLockedUntil = new Date(Date.now() - 1)
    await expect(
      loginUser({ email: 'user@example.test', password: 'wrong' }, request),
    ).rejects.toMatchObject({ statusCode: 401 })
    expect(account.failedLoginAttempts).toBe(1)
    expect(account.loginLockedUntil).toBeNull()
  })

  it('does not count attempts against an unknown email', async () => {
    await expect(
      loginUser({ email: 'unknown@example.test', password: 'wrong' }, request),
    ).rejects.toMatchObject({ statusCode: 401 })
    expect(User.findOneAndUpdate).not.toHaveBeenCalled()
  })
})
