import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const eventRegistrationSchema = new mongoose.Schema(
  {
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    attendeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    registrationNumber: { type: String, required: true, unique: true },
    status: { type: String, enum: ['confirmed', 'cancelled', 'attended'], default: 'confirmed' },
    registeredAt: { type: Date, default: Date.now },
    checkedInAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true },
)
eventRegistrationSchema.index(
  { expoId: 1, attendeeId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['confirmed', 'attended'] } } },
)
eventRegistrationSchema.index({ attendeeId: 1, status: 1, expoId: 1 })
publicJson(eventRegistrationSchema)

const sessionRegistrationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    attendeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventRegistrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventRegistration',
      required: true,
    },
    status: { type: String, enum: ['confirmed', 'cancelled', 'attended'], default: 'confirmed' },
    registeredAt: { type: Date, default: Date.now },
    checkedInAt: Date,
  },
  { timestamps: true },
)
sessionRegistrationSchema.index(
  { sessionId: 1, attendeeId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['confirmed', 'attended'] } } },
)
publicJson(sessionRegistrationSchema)

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema)
export const SessionRegistration = mongoose.model('SessionRegistration', sessionRegistrationSchema)
