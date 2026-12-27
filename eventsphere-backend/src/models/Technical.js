import mongoose from 'mongoose'
import { publicJson } from './plugins.js'

const authSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    revokedAt: Date,
    userAgent: String,
    ipAddress: String,
  },
  { timestamps: true },
)

const passwordResetTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    usedAt: Date,
  },
  { timestamps: true },
)

const uploadedFileSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: {
      type: String,
      enum: [
        'expoCover',
        'companyLogo',
        'avatar',
        'productImage',
        'applicationDocument',
        'feedbackAttachment',
      ],
      required: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloudinary', 'private', 'mongodb'],
      required: true,
    },
    data: { type: Buffer, select: false },
    storageKey: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 1 },
    isPublic: { type: Boolean, default: false },
    url: String,
  },
  { timestamps: true },
)

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, required: true, index: true },
    entityType: String,
    entityId: mongoose.Schema.Types.ObjectId,
    requestId: String,
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)
auditLogSchema.index({ createdAt: -1 })

for (const schema of [
  authSessionSchema,
  passwordResetTokenSchema,
  uploadedFileSchema,
  auditLogSchema,
])
  publicJson(schema)

export const AuthSession = mongoose.model('AuthSession', authSessionSchema)
export const PasswordResetToken = mongoose.model('PasswordResetToken', passwordResetTokenSchema)
export const UploadedFile = mongoose.model('UploadedFile', uploadedFileSchema)
export const AuditLog = mongoose.model('AuditLog', auditLogSchema)
