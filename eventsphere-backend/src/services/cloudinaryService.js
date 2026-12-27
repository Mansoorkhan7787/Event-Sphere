import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { env } from '../config/env.js'

export const cloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret,
)

export async function uploadPublicMedia(file) {
  if (!cloudinaryConfigured) return null
  const timestamp = Math.floor(Date.now() / 1000)
  const folder = 'eventsphere/public'
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${env.cloudinary.apiSecret}`)
    .digest('hex')
  const body = new FormData()
  body.append(
    'file',
    new Blob([await fs.readFile(file.path)], { type: file.mimetype }),
    file.originalname,
  )
  body.append('api_key', env.cloudinary.apiKey)
  body.append('timestamp', String(timestamp))
  body.append('folder', folder)
  body.append('signature', signature)
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/auto/upload`,
    { method: 'POST', body },
  )
  if (!response.ok) throw new Error(`Cloudinary upload failed with status ${response.status}`)
  const result = await response.json()
  return { storageKey: result.public_id, url: result.secure_url, bytes: result.bytes }
}
