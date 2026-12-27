import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, maxlength: 180 },
    message: { type: String, required: true, maxlength: 2000 },
    type: { type: String, required: true, index: true },
    relatedEntityId: mongoose.Schema.Types.ObjectId,
    relatedEntityType: String,
    isRead: { type: Boolean, default: false, index: true },
    readAt: Date,
  },
  { timestamps: true },
)
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 })
publicJson(notificationSchema)
export const Notification = mongoose.model('Notification', notificationSchema)
