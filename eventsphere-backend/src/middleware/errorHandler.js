import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { AppError } from '../errors/AppError.js'

function normalize(error) {
  if (error instanceof AppError) return error
  if (error?.code === 11000)
    return new AppError('A record with these details already exists.', {
      statusCode: 409,
      code: 'DUPLICATE_RESOURCE',
      details: error.keyValue,
    })
  if (error instanceof mongoose.Error.CastError)
    return new AppError('The supplied identifier is invalid.', {
      statusCode: 400,
      code: 'INVALID_IDENTIFIER',
    })
  if (error instanceof mongoose.Error.ValidationError) {
    return new AppError('Please correct the submitted information.', {
      statusCode: 422,
      code: 'VALIDATION_ERROR',
      errors: Object.values(error.errors).map((item) => ({
        field: item.path,
        message: item.message,
      })),
    })
  }
  return new AppError('An unexpected server error occurred.', {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
  })
}

export function notFoundHandler(request, _response, next) {
  next(
    new AppError(`Route ${request.method} ${request.originalUrl} was not found`, {
      statusCode: 404,
      code: 'ROUTE_NOT_FOUND',
    }),
  )
}

export function errorHandler(error, request, response, _next) {
  const normalized = normalize(error)
  request.log?.[normalized.statusCode >= 500 ? 'error' : 'warn'](
    { err: error, code: normalized.code },
    normalized.message,
  )
  const body = {
    success: false,
    code: normalized.code,
    message: normalized.message,
    errors: normalized.errors || [],
    requestId: request.id,
  }
  if (!env.isProduction && normalized.details) body.details = normalized.details
  response.status(normalized.statusCode).json(body)
}
