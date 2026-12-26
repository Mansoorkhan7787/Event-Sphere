import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError, conflict, unauthorized } from '../errors/AppError.js'
import { isDatabaseReady } from '../config/database.js'
import { User } from '../models/User.js'
import { AuthSession, PasswordResetToken } from '../models/Technical.js'
import { hashToken, randomToken } from '../utils/crypto.js'

const cookieBase = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
}
const loginLockDurationMs = 24 * 60 * 60 * 1000
const lockError = () =>
  new AppError(
    'Too many incorrect login attempts. Please try again after your 24-hour lock period ends.',
    { statusCode: 423, code: 'ACCOUNT_LOCKED' },
  )
const unlockedFilter = (now) => ({
  $or: [{ loginLockedUntil: null }, { loginLockedUntil: { $lte: now } }],
})

function signAccessToken(user, sessionId) {
  return jwt.sign({ role: user.role, sid: String(sessionId) }, env.jwtSecret, {
    subject: String(user._id),
    expiresIn: env.jwtAccessExpiry,
    issuer: 'eventsphere-api',
    audience: 'eventsphere-web',
  })
}

function signRefreshToken(user, sessionId) {
  return jwt.sign({ sid: String(sessionId), type: 'refresh' }, env.jwtRefreshSecret, {
    subject: String(user._id),
    expiresIn: env.jwtRefreshExpiry,
    issuer: 'eventsphere-api',
    audience: 'eventsphere-web',
  })
}

function decodeExpiry(token) {
  return new Date(jwt.decode(token).exp * 1000)
}

export function setAuthCookies(response, accessToken, refreshToken) {
  response.cookie('accessToken', accessToken, {
    ...cookieBase,
    maxAge: Math.max(0, decodeExpiry(accessToken) - Date.now()),
  })
  response.cookie('refreshToken', refreshToken, {
    ...cookieBase,
    maxAge: Math.max(0, decodeExpiry(refreshToken) - Date.now()),
  })
}

export function clearAuthCookies(response) {
  response.clearCookie('accessToken', cookieBase)
  response.clearCookie('refreshToken', cookieBase)
  response.clearCookie('csrfToken', {
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  })
}

export async function createSession(user, request) {
  const placeholder = randomToken()
  const session = await AuthSession.create({
    userId: user._id,
    refreshTokenHash: hashToken(placeholder),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: request.get('user-agent'),
    ipAddress: request.ip,
  })
  const refreshToken = signRefreshToken(user, session._id)
  session.refreshTokenHash = hashToken(refreshToken)
  session.expiresAt = decodeExpiry(refreshToken)
  await session.save()
  return { accessToken: signAccessToken(user, session._id), refreshToken, session }
}

export async function registerUser(input, request) {
  if (await User.exists({ email: input.email }))
    throw conflict('An account with this email already exists.', 'EMAIL_ALREADY_EXISTS')
  const user = await User.create({
    fullName: input.fullName,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, 12),
    role: input.role,
    phone: input.phone,
    consentAt: new Date(),
  })
  return { user, ...(await createSession(user, request)) }
}

export async function loginUser(input, request) {
  if (!isDatabaseReady())
    throw new AppError('Database is temporarily unavailable. Please try again shortly.', {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
    })
  const user = await User.findOne({ email: input.email }).select(
    '+passwordHash +failedLoginAttempts +loginLockedUntil',
  )
  if (!user || !user.isActive) throw unauthorized('Email or password is incorrect')
  const now = new Date()
  if (user.loginLockedUntil && user.loginLockedUntil > now) throw lockError()
  if (!(await bcrypt.compare(input.password, user.passwordHash))) {
    const updated = await User.findOneAndUpdate(
      { _id: user._id, isActive: true, ...unlockedFilter(now) },
      [
        {
          $set: {
            failedLoginAttempts: {
              $cond: [
                {
                  $and: [
                    { $ne: [{ $ifNull: ['$loginLockedUntil', null] }, null] },
                    { $lte: ['$loginLockedUntil', now] },
                  ],
                },
                1,
                { $add: [{ $ifNull: ['$failedLoginAttempts', 0] }, 1] },
              ],
            },
          },
        },
        {
          $set: {
            loginLockedUntil: {
              $cond: [
                { $gte: ['$failedLoginAttempts', 3] },
                new Date(now.getTime() + loginLockDurationMs),
                null,
              ],
            },
          },
        },
      ],
      { new: true, updatePipeline: true },
    ).select('+failedLoginAttempts +loginLockedUntil')
    if (!updated || updated.loginLockedUntil > now) throw lockError()
    throw unauthorized('Email or password is incorrect')
  }
  const unlocked = await User.findOneAndUpdate(
    { _id: user._id, isActive: true, ...unlockedFilter(now) },
    { $set: { failedLoginAttempts: 0, loginLockedUntil: null } },
    { new: true },
  )
  if (!unlocked) throw lockError()
  return { user: unlocked, ...(await createSession(unlocked, request)) }
}

export async function rotateRefreshToken(token, request) {
  let payload
  try {
    payload = jwt.verify(token, env.jwtRefreshSecret, {
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
    })
  } catch {
    throw unauthorized('Refresh session is invalid or expired')
  }
  const session = await AuthSession.findOne({
    _id: payload.sid,
    userId: payload.sub,
    revokedAt: null,
  }).select('+refreshTokenHash')
  if (!session || session.expiresAt <= new Date() || session.refreshTokenHash !== hashToken(token))
    throw unauthorized('Refresh session is invalid or expired')
  session.revokedAt = new Date()
  await session.save()
  const user = await User.findById(payload.sub)
  if (!user?.isActive) throw unauthorized('This account is unavailable')
  return { user, ...(await createSession(user, request)) }
}

export async function revokeSession(sessionId) {
  if (sessionId)
    await AuthSession.updateOne(
      { _id: sessionId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    )
}

export async function createPasswordReset(email) {
  const user = await User.findOne({ email })
  if (!user) return null
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: null },
    { $set: { usedAt: new Date() } },
  )
  const token = randomToken()
  await PasswordResetToken.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + env.passwordResetTtlMinutes * 60 * 1000),
  })
  return { user, token }
}

export async function resetPassword(token, password) {
  const now = new Date()
  // Claim the token in one database operation so two requests cannot both use it.
  const record = await PasswordResetToken.findOneAndUpdate(
    { tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: now } },
    { $set: { usedAt: now } },
    { new: true },
  )
  if (!record) throw unauthorized('Password reset link is invalid or expired')
  const passwordHash = await bcrypt.hash(password, 12)
  await Promise.all([
    User.updateOne({ _id: record.userId }, { $set: { passwordHash } }),
    AuthSession.updateMany(
      { userId: record.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ),
  ])
}
