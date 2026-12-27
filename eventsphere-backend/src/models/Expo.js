import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const hallSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    unit: { type: String, enum: ['px', 'm'], default: 'px' },
    layoutConfig: { type: mongoose.Schema.Types.Mixed, default: {} },
    publishedAt: Date,
  },
  { _id: true },
)

const expoSchema = new mongoose.Schema(
  {
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    theme: String,
    category: { type: String, required: true, trim: true },
    coverImageUrl: String,
    venue: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    openingTime: String,
    closingTime: String,
    timeZone: { type: String, default: 'Asia/Karachi' },
    registrationDeadline: Date,
    applicationDeadline: Date,
    maxAttendees: { type: Number, min: 1, default: 1000 },
    registrationCount: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    halls: { type: [hallSchema], default: [] },
    floorPlanVersion: { type: Number, min: 0, default: 0 },
    floorPlanPublishedAt: Date,
  },
  { timestamps: true },
)

expoSchema.index({ slug: 1 }, { unique: true })
expoSchema.index({ status: 1, startDate: 1 })
expoSchema.index({ status: 1, endDate: -1 })
expoSchema.index({ category: 1, city: 1, startDate: 1 })
expoSchema.index({ title: 'text', description: 'text', category: 'text', city: 'text' })
publicJson(expoSchema)
export const Expo = mongoose.model('Expo', expoSchema)
