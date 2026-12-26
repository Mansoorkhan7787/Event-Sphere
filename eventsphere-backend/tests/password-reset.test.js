import bcrypt from 'bcryptjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetPassword } from '../src/services/authService.js'
import { PasswordResetToken, AuthSession } from '../src/models/Technical.js'
import { User } from '../src/models/User.js'
import { hashToken } from '../src/utils/crypto.js'

const token = 'a'.repeat(64)
const userId = '507f1f77bcf86cd799439011'
afterEach(() => vi.restoreAllMocks())

describe('password reset', () => {
  it('claims a valid token once, hashes the password and revokes sessions', async () => {
    const claim = vi.spyOn(PasswordResetToken, 'findOneAndUpdate').mockResolvedValueOnce({ userId }).mockResolvedValueOnce(null)
    const updateUser = vi.spyOn(User, 'updateOne').mockResolvedValue({ acknowledged: true })
    const revokeSessions = vi.spyOn(AuthSession, 'updateMany').mockResolvedValue({ acknowledged: true })
    await resetPassword(token, 'NewPassword123')
    expect(claim.mock.calls[0][0]).toEqual({ tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: expect.any(Date) } })
    expect(claim.mock.calls[0][1]).toEqual({ $set: { usedAt: expect.any(Date) } })
    const hash = updateUser.mock.calls[0][1].$set.passwordHash
    expect(hash).not.toBe('NewPassword123')
    expect(await bcrypt.compare('NewPassword123', hash)).toBe(true)
    expect(revokeSessions).toHaveBeenCalledWith({ userId, revokedAt: null }, { $set: { revokedAt: expect.any(Date) } })
    await expect(resetPassword(token, 'AnotherPassword123')).rejects.toMatchObject({ statusCode: 401 })
    expect(updateUser).toHaveBeenCalledTimes(1)
  })
  it('rejects expired or unknown tokens without changing the password', async () => {
    vi.spyOn(PasswordResetToken, 'findOneAndUpdate').mockResolvedValue(null)
    const update = vi.spyOn(User, 'updateOne')
    await expect(resetPassword(token, 'NewPassword123')).rejects.toMatchObject({ statusCode: 401 })
    expect(update).not.toHaveBeenCalled()
  })
})
