import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const boothReservationSchema = new mongoose.Schema(
  {
    boothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth', required: true },
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    exhibitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorProfile',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorApplication',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired'],
      default: 'pending',
      index: true,
    },
    reservedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    allocatedAt: Date,
    allocatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: Date,
  },
  { timestamps: true },
)

boothReservationSchema.index(
  { boothId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } } },
)
boothReservationSchema.index({ exhibitorId: 1, expoId: 1, status: 1 })
publicJson(boothReservationSchema)
export const BoothReservation = mongoose.model('BoothReservation', boothReservationSchema)
