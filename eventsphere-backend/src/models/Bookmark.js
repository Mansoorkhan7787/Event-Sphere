import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const bookmarkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    reminderEnabled: { type: Boolean, default: false },
    reminderSentAt: Date,
  },
  { timestamps: true },
)
bookmarkSchema.index({ userId: 1, sessionId: 1 }, { unique: true })
publicJson(bookmarkSchema)
export const Bookmark = mongoose.model('Bookmark', bookmarkSchema)
