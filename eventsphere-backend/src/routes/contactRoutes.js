import { Router } from 'express'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { ContactInquiry } from '../models/ContactInquiry.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { notFound } from '../errors/AppError.js'

export const contactRoutes = Router()
const contactLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many inquiries. Please try again later.' },
})
const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  subject: z.enum(['Plan an expo', 'Exhibitor support', 'Attendee help', 'Technical inquiry']),
  description: z.string().trim().min(5).max(5000),
})

contactRoutes.post(
  '/',
  contactLimit,
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    await ContactInquiry.create(req.body)
    sendSuccess(res, { statusCode: 201, message: 'Your inquiry has been submitted.' })
  }),
)
contactRoutes.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25))
    const [inquiries, total] = await Promise.all([
      ContactInquiry.find()
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit),
      ContactInquiry.countDocuments(),
    ])
    sendSuccess(res, {
      data: inquiries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  }),
)
contactRoutes.patch(
  '/:id/resolve',
  authenticate,
  authorize('admin'),
  validate({ params: z.object({ id: z.string().regex(/^[a-fA-F0-9]{24}$/) }) }),
  asyncHandler(async (req, res) => {
    const inquiry = await ContactInquiry.findByIdAndUpdate(
      req.params.id,
      { status: 'resolved' },
      { new: true, runValidators: true },
    )
    if (!inquiry) throw notFound('Inquiry')
    sendSuccess(res, { data: inquiry })
  }),
)
