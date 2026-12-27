import { env } from '../config/env.js'
import { forbidden } from '../errors/AppError.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function csrfProtection(request, _response, next) {
  if (
    SAFE_METHODS.has(request.method) ||
    env.cookieSameSite !== 'none' ||
    request.headers.authorization
  )
    return next()
  const cookieToken = request.cookies?.csrfToken
  const headerToken = request.headers['x-csrf-token']
  if (!cookieToken || !headerToken || cookieToken !== headerToken)
    return next(forbidden('CSRF validation failed'))
  return next()
}
