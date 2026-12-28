import path from 'node:path'
import fs from 'node:fs/promises'
import { UploadedFile } from '../models/Technical.js'
import { notFound, forbidden, badRequest } from '../errors/AppError.js'
import { env } from '../config/env.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { uploadPublicMedia } from '../services/cloudinaryService.js'

export const uploadFile = asyncHandler(async (req, res) => {
  if (['avatar', 'companyLogo', 'expoCover', 'applicationDocument'].includes(req.body.category)) {
    try {
      if (req.body.category === 'expoCover' && req.auth.role !== 'admin')
        throw forbidden('Only organizers can upload expo images.')
      const data = await fs.readFile(req.file.path)
      const extension = path.extname(req.file.originalname).toLowerCase()
      const png = data.length >= 8 && data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
      const jpeg = data.length >= 3 && data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
      const webp = data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
      const image = (png && extension === '.png' && req.file.mimetype === 'image/png') || (jpeg && ['.jpg', '.jpeg'].includes(extension) && req.file.mimetype === 'image/jpeg') || (webp && extension === '.webp' && req.file.mimetype === 'image/webp')
      const isDocument = req.body.category === 'applicationDocument'
      const pdf = data.subarray(0, 5).toString('ascii') === '%PDF-' && extension === '.pdf' && req.file.mimetype === 'application/pdf'
      if (!(isDocument ? pdf : image)) throw badRequest(isDocument ? 'Application documents must be PDF files.' : 'Image must be PNG, JPG, JPEG or WebP.', 'UNSUPPORTED_FILE_TYPE')
      const maxMb = isDocument ? Math.min(env.maxDocumentSizeMb, 10) : Math.min(env.maxImageSizeMb, 5)
      if (data.length > maxMb * 1024 * 1024) throw badRequest(`File must be ${maxMb} MB or smaller.`, 'FILE_TOO_LARGE')
      const file = await UploadedFile.create({ ownerId: req.auth.userId, category: req.body.category, storageProvider: 'mongodb', storageKey: req.file.filename, originalName: req.file.originalname, mimeType: req.file.mimetype, size: data.length, isPublic: !isDocument, data })
      file.url = `/api/v1/uploads/${file.id}`
      await file.save()
      return sendSuccess(res, { statusCode: 201, message: 'File uploaded', data: { id: file.id, url: file.url } })
    } finally {
      await fs.unlink(req.file.path).catch(() => {})
    }
  }
  const isPublic = ['expoCover', 'companyLogo', 'avatar', 'productImage'].includes(
    req.body.category,
  )
  const cloud = isPublic ? await uploadPublicMedia(req.file) : null
  if (cloud) await fs.unlink(req.file.path)
  const file = await UploadedFile.create({
    ownerId: req.auth.userId,
    category: req.body.category,
    storageProvider: cloud ? 'cloudinary' : 'local',
    storageKey: cloud?.storageKey || req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: cloud?.bytes || req.file.size,
    isPublic,
    url: cloud?.url,
  })
  if (!cloud) {
    file.url = `/api/v1/uploads/${file.id}`
    await file.save()
  }
  sendSuccess(res, { statusCode: 201, message: 'File uploaded', data: file })
})

export const getFile = asyncHandler(async (req, res) => {
  const file = await UploadedFile.findById(req.params.id).select('+data')
  if (!file) throw notFound('File')
  if (!file.isPublic && String(file.ownerId) !== req.auth?.userId && req.auth?.role !== 'admin')
    throw forbidden()
  if (file.storageProvider === 'cloudinary') return res.redirect(file.url)
  if (file.storageProvider === 'mongodb') {
    if (!file.data) throw notFound('File')
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Cache-Control', file.isPublic ? 'public, max-age=86400' : 'private, no-store')
    return res.type(file.mimeType).send(file.data)
  }
  res.sendFile(path.resolve('storage/uploads', file.storageKey))
})
