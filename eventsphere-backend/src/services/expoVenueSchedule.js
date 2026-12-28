import { createHash, randomUUID } from 'node:crypto'
import { Expo } from '../models/Expo.js'
import { conflict } from '../errors/AppError.js'

const message = 'An Expo is already scheduled at this venue during the selected date and time. Please select another time or venue.'
const normalize = (value) => String(value || '').trim().replace(/\s+/g, ' ').toLowerCase()
const exactPattern = (value) => new RegExp(`^\\s*${normalize(value).split(' ').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')}\\s*$`, 'i')
const dateLabel = (date) => new Date(date).toISOString().slice(0, 10)

// A missing opening or closing time reserves the rest of that calendar day.
export function schedulesOverlap(a, b) {
  const start = (expo) => `${dateLabel(expo.startDate)}T${expo.openingTime || '00:00'}`
  const end = (expo) => expo.closingTime
    ? `${dateLabel(expo.endDate)}T${expo.closingTime}`
    : `${dateLabel(expo.endDate)}T24:00`
  return start(a) < end(b) && start(b) < end(a)
}

// Serialize check-and-save per venue across server instances, including retries.
export async function withVenueScheduleLock(expo, save, excludeId) {
  if (expo.status === 'cancelled' || !expo.venue || !expo.city || !expo.startDate || !expo.endDate) return save()
  const key = createHash('sha256').update(`${normalize(expo.city)}\0${normalize(expo.venue)}`).digest('hex')
  const locks = Expo.db.collection('expoVenueLocks')
  const token = randomUUID()
  let acquired = false
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const now = new Date()
    try {
      const result = await locks.findOneAndUpdate(
        { _id: key, $or: [{ expiresAt: { $lte: now } }, { expiresAt: { $exists: false } }] },
        { $set: { token, expiresAt: new Date(now.getTime() + 120000) } },
        { upsert: true, returnDocument: 'after' },
      )
      if (result?.token === token) { acquired = true; break }
    } catch (error) {
      if (error.code !== 11000) throw error
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  if (!acquired) throw conflict('This venue is being updated. Please try again.', 'VENUE_BUSY')
  try {
    const filter = {
      city: exactPattern(expo.city), venue: exactPattern(expo.venue), status: { $ne: 'cancelled' },
      startDate: { $lte: new Date(expo.endDate) }, endDate: { $gte: new Date(expo.startDate) },
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }
    const candidates = await Expo.find(filter).select('startDate endDate openingTime closingTime')
    if (candidates.some((candidate) => schedulesOverlap(expo, candidate))) throw conflict(message, 'EXPO_VENUE_CONFLICT')
    return await save()
  } finally {
    await locks.deleteOne({ _id: key, token }).catch(() => {})
  }
}
