import mongoose from 'mongoose'
import { AppError } from '../errors/AppError.js'

export const validate =
  (schemas = {}) =>
  (request, _response, next) => {
    const errors = []
    for (const location of ['params', 'query', 'body']) {
      if (!schemas[location]) continue
      const parsed = schemas[location].safeParse(request[location])
      if (!parsed.success) {
        errors.push(
          ...parsed.error.issues.map((issue) => ({
            field: [location, ...issue.path].join('.'),
            message: issue.message,
          })),
        )
      } else {
        request[location] = parsed.data
      }
    }
    if (errors.length)
      return next(
        new AppError('Please correct the submitted information.', {
          statusCode: 422,
          code: 'VALIDATION_ERROR',
          errors,
        }),
      )
    return next()
  }

export const objectId = (value) => mongoose.isValidObjectId(value)
