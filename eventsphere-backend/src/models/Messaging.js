import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const conversationSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    expoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo' },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
)
conversationSchema.index({ participants: 1, lastMessageAt: -1 })
publicJson(conversationSchema)

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    messageType: { type: String, enum: ['text', 'system', 'attachment'], default: 'text' },
    attachmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'UploadedFile' },
    readBy: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        readAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
)
messageSchema.index({ conversationId: 1, createdAt: -1 })
publicJson(messageSchema)

export const Conversation = mongoose.model('Conversation', conversationSchema)
export const Message = mongoose.model('Message', messageSchema)
