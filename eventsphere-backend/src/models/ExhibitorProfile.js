import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const exhibitorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    companyName: { type: String, required: true, trim: true, maxlength: 180 },
    companyLogoUrl: String,
    description: { type: String, trim: true, maxlength: 3000 },
    industry: { type: String, required: true, trim: true, maxlength: 120 },
    website: String,
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: String,
    address: { line1: String, line2: String, city: String, country: String, postalCode: String },
    publicContactEnabled: { type: Boolean, default: false },
  },
  { timestamps: true },
)

exhibitorProfileSchema.index({ companyName: 'text', description: 'text', industry: 'text' })
publicJson(exhibitorProfileSchema)
export const ExhibitorProfile = mongoose.model('ExhibitorProfile', exhibitorProfileSchema)
