import { rateLimit } from 'express-rate-limit'

const base = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests. Please try again later.',
    errors: [],
  },
}

export const apiRateLimit = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 500 })
export const authRateLimit = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 20 })
export const passwordResetRateLimit = rateLimit({ ...base, windowMs: 60 * 60 * 1000, limit: 5 })
