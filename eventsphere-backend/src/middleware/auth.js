import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { forbidden, unauthorized } from '../errors/AppError.js'
import { User } from '../models/User.js'
import { asyncHandler } from '../utils/asyncHandler.js'

function accessTokenFrom(request) {
  if (request.cookies?.accessToken) return request.cookies.accessToken
  const header = request.headers.authorization
  return header?.startsWith('Bearer ') ? header.slice(7) : null
}

export const authenticate = asyncHandler(async (request, _response, next) => {
  const token = accessTokenFrom(request)
  if (!token) throw unauthorized()
  let payload
  try {
    payload = jwt.verify(token, env.jwtSecret, {
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
    })
  } catch {
    throw unauthorized('Your session is invalid or has expired')
  }
  const user = await User.findById(payload.sub)
  if (!user || !user.isActive) throw unauthorized('This account is unavailable')
  request.auth = { userId: String(user._id), role: user.role, sessionId: payload.sid }
  request.user = user
  next()
})

export const optionalAuthenticate = asyncHandler(async (request, _response, next) => {
  const token = accessTokenFrom(request)
  if (!token) return next()
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      issuer: 'eventsphere-api',
      audience: 'eventsphere-web',
    })
    const user = await User.findById(payload.sub)
    if (user?.isActive) {
      request.auth = { userId: String(user._id), role: user.role, sessionId: payload.sid }
      request.user = user
    }
  } catch {
    // Public routes remain public when an optional token is stale.
  }
  next()
})

export const authorize =
  (...roles) =>
  (request, _response, next) =>
    roles.includes(request.auth?.role)
      ? next()
      : next(forbidden('Your account does not have permission for this operation'))
