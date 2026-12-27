import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const boothSchema = new mongoose.Schema(
  {
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    hallId: { type: mongoose.Schema.Types.ObjectId, required: true },
    boothNumber: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    width: { type: Number, required: true, min: 1 },
    height: { type: Number, required: true, min: 1 },
    positionX: { type: Number, required: true, min: 0 },
    positionY: { type: Number, required: true, min: 0 },
    rotation: { type: Number, default: 0, min: 0, max: 359 },
    status: {
      type: String,
      enum: ['available', 'reserved', 'allocated', 'unavailable'],
      default: 'available',
      index: true,
    },
    description: { type: String, maxlength: 1000 },
    allocatedExhibitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExhibitorProfile' },
    version: { type: Number, default: 0 },
  },
  { timestamps: true, optimisticConcurrency: true },
)

boothSchema.index({ expoId: 1, boothNumber: 1 }, { unique: true })
boothSchema.index({ expoId: 1, hallId: 1, status: 1 })
publicJson(boothSchema)
export const Booth = mongoose.model('Booth', boothSchema)
