import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const contactInquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    subject: { type: String, required: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  },
  { timestamps: true },
)

publicJson(contactInquirySchema)
export const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema)
