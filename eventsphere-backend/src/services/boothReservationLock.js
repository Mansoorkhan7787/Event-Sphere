import { randomUUID } from 'node:crypto'
import { BoothReservation } from '../models/BoothReservation.js'
import { conflict } from '../errors/AppError.js'

// Serialize one exhibitor's reservations within an expo across API instances.
export async function withBoothReservationLock(expoId, exhibitorId, action, busyMessage = 'Your booth reservation is being processed. Please try again.') {
  const locks = BoothReservation.db.collection('boothReservationLocks')
  const key = `${String(expoId).toLowerCase()}:${String(exhibitorId).toLowerCase()}`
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
  if (!acquired) throw conflict(busyMessage, 'BOOTH_RESERVATION_BUSY')
  try { return await action() }
  finally { await locks.deleteOne({ _id: key, token }).catch(() => {}) }
}
