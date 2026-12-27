import crypto from 'node:crypto'

export const randomToken = () => crypto.randomBytes(32).toString('hex')
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')
export const registrationReference = (prefix = 'ES') =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
