import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const staffSchema = new mongoose.Schema(
  {
    exhibitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorProfile',
      required: true,
      index: true,
    },
    boothId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    fullName: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)
publicJson(staffSchema)
export const Staff = mongoose.model('Staff', staffSchema)
