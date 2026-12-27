export class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', errors = [], details } = {}) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.errors = errors
    this.details = details
    this.isOperational = true
  }
}

export const badRequest = (message, code = 'BAD_REQUEST', errors = []) =>
  new AppError(message, { statusCode: 400, code, errors })
export const unauthorized = (message = 'Authentication required') =>
  new AppError(message, { statusCode: 401, code: 'AUTHENTICATION_REQUIRED' })
export const forbidden = (message = 'Access denied') =>
  new AppError(message, { statusCode: 403, code: 'ACCESS_DENIED' })
export const notFound = (resource = 'Resource') =>
  new AppError(`${resource} not found`, { statusCode: 404, code: 'NOT_FOUND' })
export const conflict = (message, code = 'CONFLICT') =>
  new AppError(message, { statusCode: 409, code })
