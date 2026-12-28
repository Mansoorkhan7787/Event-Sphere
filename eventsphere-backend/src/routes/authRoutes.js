import { Router } from 'express'
import {
  completePasswordReset,
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  register,
} from '../controllers/authController.js'
import { authenticate } from '../middleware/auth.js'
import { passwordResetRateLimit } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validations/auth.js'

export const authRouter = Router()
authRouter.post('/register', validate({ body: registerSchema }), register)
authRouter.post('/login', validate({ body: loginSchema }), login)
authRouter.post('/refresh', validate({ body: refreshSchema }), refresh)
authRouter.post('/logout', authenticate, logout)
authRouter.get('/me', authenticate, me)
authRouter.post(
  '/forgot-password',
  passwordResetRateLimit,
  validate({ body: forgotPasswordSchema }),
  forgotPassword,
)
authRouter.post(
  '/reset-password',
  passwordResetRateLimit,
  validate({ body: resetPasswordSchema }),
  completePasswordReset,
)
