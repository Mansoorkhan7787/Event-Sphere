import path from 'node:path'
import fs from 'node:fs/promises'
import { UploadedFile } from '../models/Technical.js'
import { notFound, forbidden } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { uploadPublicMedia } from '../services/cloudinaryService.js'

export const uploadFile = asyncHandler(async (req, res) => {
  const isPublic = ['expoCover', 'companyLogo', 'avatar', 'productImage'].includes(req.body.category)
  const cloud = isPublic ? await uploadPublicMedia(req.file) : null
  if (cloud) await fs.unlink(req.file.path)
  const file = await UploadedFile.create({ ownerId: req.auth.userId, category: req.body.category, storageProvider: cloud ? 'cloudinary' : 'local', storageKey: cloud?.storageKey || req.file.filename, originalName: req.file.originalname, mimeType: req.file.mimetype, size: cloud?.bytes || req.file.size, isPublic, url: cloud?.url })
  if (!cloud) { file.url = `/api/v1/uploads/${file.id}`; await file.save() }
  sendSuccess(res, { statusCode: 201, message: 'File uploaded', data: file })
})

export const getFile = asyncHandler(async (req, res) => {
  const file = await UploadedFile.findById(req.params.id)
  if (!file) throw notFound('File')
  if (!file.isPublic && String(file.ownerId) !== req.auth?.userId && req.auth?.role !== 'admin') throw forbidden()
  if (file.storageProvider === 'cloudinary') return res.redirect(file.url)
  res.sendFile(path.resolve('storage/uploads', file.storageKey))
})
