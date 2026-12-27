import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const statusHistorySchema = new mongoose.Schema(
  {
    status: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: String,
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)
const exhibitorApplicationSchema = new mongoose.Schema(
  {
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    exhibitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorProfile',
      required: true,
      index: true,
    },
    companyDetails: { type: mongoose.Schema.Types.Mixed, required: true },
    productsDescription: { type: String, required: true, maxlength: 5000 },
    documents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'UploadedFile' }],
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'withdrawn'],
      default: 'pending',
      index: true,
    },
    rejectionReason: String,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true },
)

exhibitorApplicationSchema.index(
  { expoId: 1, exhibitorId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending', 'approved'] } } },
)
publicJson(exhibitorApplicationSchema)
export const ExhibitorApplication = mongoose.model(
  'ExhibitorApplication',
  exhibitorApplicationSchema,
)
