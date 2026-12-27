import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const feedbackSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo' },
    subject: { type: String, required: true, maxlength: 180 },
    category: { type: String, required: true, maxlength: 80 },
    description: { type: String, required: true, maxlength: 5000 },
    rating: { type: Number, min: 1, max: 5 },
    attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'UploadedFile' }],
    status: {
      type: String,
      enum: ['open', 'inProgress', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    adminResponse: String,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
)
publicJson(feedbackSchema)
export const Feedback = mongoose.model('Feedback', feedbackSchema)
