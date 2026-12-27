import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { env } from '../config/env.js'
import { authenticate, optionalAuthenticate } from '../middleware/auth.js'
import { badRequest } from '../errors/AppError.js'
import { getFile, uploadFile } from '../controllers/uploadController.js'

const directory = path.resolve('storage/uploads')
fs.mkdirSync(directory, { recursive: true })
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
const storage = multer.diskStorage({
  destination: directory,
  filename: (_req, file, done) =>
    done(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
})
const uploader = multer({
  storage,
  limits: { fileSize: env.maxDocumentSizeMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) =>
    allowed.has(file.mimetype)
      ? done(null, true)
      : done(badRequest('Only JPG, PNG, WebP and PDF files are accepted', 'UNSUPPORTED_FILE_TYPE')),
})

export const uploadRoutes = Router()
uploadRoutes.post(
  '/',
  authenticate,
  uploader.single('file'),
  (req, _res, next) => (req.file ? next() : next(badRequest('A file is required'))),
  uploadFile,
)
uploadRoutes.get('/:id', optionalAuthenticate, getFile)
