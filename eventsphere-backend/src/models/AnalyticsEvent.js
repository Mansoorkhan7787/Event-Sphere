import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const analyticsEventSchema = new mongoose.Schema(
  {
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    eventType: {
      type: String,
      enum: [
        'expoViewed',
        'exhibitorViewed',
        'boothVisited',
        'sessionBookmarked',
        'sessionRegistered',
        'inquirySent',
        'attendeeCheckedIn',
      ],
      required: true,
      index: true,
    },
    entityId: mongoose.Schema.Types.ObjectId,
    entityType: String,
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)
analyticsEventSchema.index({ expoId: 1, createdAt: -1 })
analyticsEventSchema.index({ eventType: 1, createdAt: -1 })
publicJson(analyticsEventSchema)
export const AnalyticsEvent = mongoose.model('AnalyticsEvent', analyticsEventSchema)
