import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const speakerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    designation: String,
    organization: String,
    biography: String,
    avatarUrl: String,
  },
  { _id: false },
)
const sessionSchema = new mongoose.Schema(
  {
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 220 },
    description: { type: String, required: true, maxlength: 6000 },
    topic: { type: String, trim: true },
    sessionType: {
      type: String,
      enum: ['seminar', 'workshop', 'keynote', 'panelDiscussion', 'networking'],
      required: true,
    },
    speakers: { type: [speakerSchema], default: [] },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    location: { type: String, required: true },
    capacity: { type: Number, required: true, min: 1 },
    registrationCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
      default: 'scheduled',
    },
  },
  { timestamps: true },
)
sessionSchema.index({ expoId: 1, startTime: 1 })
sessionSchema.index({ expoId: 1, location: 1, startTime: 1, endTime: 1 })
sessionSchema.index({ title: 'text', topic: 'text', description: 'text' })
publicJson(sessionSchema)
export const Session = mongoose.model('Session', sessionSchema)
