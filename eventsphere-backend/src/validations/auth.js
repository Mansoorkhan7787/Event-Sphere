import { z } from 'zod'

const email = z.string().trim().toLowerCase().email().max(254)
const password = z
  .string()
  .min(8)
  .max(128)
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number')

export const registerSchema = z.object({
  fullName: z.string().trim().min(3, 'Enter at least 3 characters.').max(30, 'Use no more than 30 characters.'),
  email,
  password,
  role: z.enum(['exhibitor', 'attendee']),
  phone: z.string().trim().max(30).optional(),
  consent: z.literal(true, { error: 'Consent is required' }),
})

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) })
export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z.object({ token: z.string().min(32), password })
export const refreshSchema = z
  .object({ refreshToken: z.string().optional() })
  .optional()
  .default({})
