export const sendSuccess = (
  response,
  { statusCode = 200, message = 'Operation completed successfully', data = null, pagination } = {},
) => {
  const body = { success: true, message, data }
  if (pagination) body.pagination = pagination
  return response.status(statusCode).json(body)
}

export const toPublicId = (document) => {
  if (!document) return document
  const value = typeof document.toObject === 'function' ? document.toObject() : { ...document }
  value.id = String(value._id || value.id)
  delete value._id
  delete value.__v
  delete value.passwordHash
  delete value.failedLoginAttempts
  delete value.loginLockedUntil
  return value
}
