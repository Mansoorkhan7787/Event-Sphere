import crypto from 'node:crypto'
import { env } from '../config/env.js'
import {
  createPasswordReset,
  clearAuthCookies,
  loginUser,
  registerUser,
  resetPassword,
  revokeSession,
  rotateRefreshToken,
  setAuthCookies,
} from '../services/authService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess, toPublicId } from '../utils/apiResponse.js'
import { isMailConfigured, sendPasswordResetMail } from '../services/mailService.js'
import { AppError } from '../errors/AppError.js'
import { notifyAdministrators } from '../services/realtimeNotificationService.js'

function completeAuth(response, result, message, statusCode = 200) {
  setAuthCookies(response, result.accessToken, result.refreshToken)
  if (env.cookieSameSite === 'none')
    response.cookie('csrfToken', crypto.randomBytes(24).toString('hex'), {
      httpOnly: false,
      secure: env.cookieSecure,
      sameSite: env.cookieSameSite,
      path: '/',
    })
  return sendSuccess(response, { statusCode, message, data: { user: toPublicId(result.user) } })
}

export const register = asyncHandler(async (request, response) => {
  const result = await registerUser(request.body, request)
  request.app
    .get('io')
    ?.emit('resource:changed', { resource: 'User', action: 'created', role: result.user.role })
  try {
    await notifyAdministrators(request.app.get('io'), {
      title: 'New account registered',
      message: `A new ${result.user.role} account has registered.`,
      type: 'accountRegistered',
      relatedEntityId: result.user._id,
      relatedEntityType: result.user.role === 'exhibitor' ? 'ExhibitorAccount' : 'AttendeeAccount',
    })
  } catch (error) {
    request.log?.error({ err: error }, 'Administrator notification could not be saved')
  }
  return completeAuth(response, result, 'Account created successfully', 201)
})
export const login = asyncHandler(async (request, response) =>
  completeAuth(response, await loginUser(request.body, request), 'Signed in successfully'),
)
export const refresh = asyncHandler(async (request, response) =>
  completeAuth(
    response,
    await rotateRefreshToken(request.cookies.refreshToken || request.body?.refreshToken, request),
    'Session refreshed',
  ),
)
export const logout = asyncHandler(async (request, response) => {
  await revokeSession(request.auth?.sessionId)
  clearAuthCookies(response)
  return sendSuccess(response, { message: 'Signed out successfully' })
})
export const me = asyncHandler(async (request, response) =>
  sendSuccess(response, { data: toPublicId(request.user) }),
)
export const forgotPassword = asyncHandler(async (request, response) => {
  if (!isMailConfigured()) {
    throw new AppError('Password reset email is temporarily unavailable. Please try again later.', {
      statusCode: 503,
      code: 'PASSWORD_RESET_UNAVAILABLE',
    })
  }
  const result = await createPasswordReset(request.body.email)
  if (result) {
    try {
      await sendPasswordResetMail(result.user, result.token)
    } catch {
      // Keep the response identical for existing and unknown email addresses.
      request.log?.error('Password reset email delivery failed')
    }
  }
  return sendSuccess(response, {
    message: 'If an account exists, password reset instructions will be sent.',
    data: null,
  })
})
export const completePasswordReset = asyncHandler(async (request, response) => {
  await resetPassword(request.body.token, request.body.password)
  clearAuthCookies(response)
  return sendSuccess(response, { message: 'Password reset successfully' })
})
