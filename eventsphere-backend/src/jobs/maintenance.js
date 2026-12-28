import { BoothReservation } from '../models/BoothReservation.js'
import { Booth } from '../models/Booth.js'
import { Bookmark } from '../models/Bookmark.js'
import { Session } from '../models/Session.js'
import { updateSessionStatuses } from '../services/sessionStatusService.js'
import { Notification } from '../models/Notification.js'
import { updateExpoStatuses } from '../services/expoStatusService.js'

export async function expireReservations(io) {
  const expired = await BoothReservation.find({
    status: 'pending',
    expiresAt: { $lte: new Date() },
  })
  if (!expired.length) return 0
  // Claim each still-expired reservation before releasing its booth. An admin
  // may have confirmed it after the initial lookup.
  const released = []
  for (const item of expired) {
    const claimed = await BoothReservation.findOneAndUpdate(
      { _id: item._id, status: 'pending', expiresAt: { $lte: new Date() } },
      { $set: { status: 'expired' } },
      { new: true },
    )
    if (!claimed) continue
    try {
      await Booth.updateOne(
        { _id: claimed.boothId, status: 'reserved' },
        { $set: { status: 'available' } },
      )
    } catch (error) {
      await BoothReservation.updateOne(
        { _id: claimed._id, status: 'expired' },
        { $set: { status: 'pending' } },
      )
      throw error
    }
    released.push(claimed)
  }
  for (const expoId of new Set(released.map((item) => String(item.expoId))))
    io?.emit('resource:changed', { resource: 'Booth', expoId })
  return released.length
}

export async function createBookmarkReminders(io) {
  const from = new Date(),
    to = new Date(Date.now() + 30 * 60000)
  const sessions = await Session.find({
    startTime: { $gte: from, $lte: to },
    status: 'scheduled',
  }).select('_id title')
  const bookmarks = await Bookmark.find({
    sessionId: { $in: sessions.map((s) => s._id) },
    reminderEnabled: true,
    reminderSentAt: null,
  })
  let sent = 0
  for (const bookmark of bookmarks) {
    const session = sessions.find((item) => String(item._id) === String(bookmark.sessionId))
    const claimed = await Bookmark.findOneAndUpdate(
      { _id: bookmark._id, reminderEnabled: true, reminderSentAt: null },
      { $set: { reminderSentAt: new Date() } },
      { new: true },
    )
    if (!claimed || !session) continue
    try {
      await Notification.create({
      userId: bookmark.userId,
      title: 'Session starting soon',
      message: `${session.title} starts within 30 minutes.`,
      type: 'sessionReminder',
      relatedEntityId: session._id,
      relatedEntityType: 'Session',
      })
    } catch (error) {
      await Bookmark.updateOne({ _id: bookmark._id, reminderSentAt: claimed.reminderSentAt }, { $set: { reminderSentAt: null } })
      throw error
    }
    sent += 1
    io?.to(`user:${bookmark.userId}`).emit('notification:new', { type: 'sessionReminder' })
  }
  return sent
}

export function startMaintenanceJobs(logger, io) {
  const run = () =>
    Promise.all([expireReservations(io), createBookmarkReminders(io), updateExpoStatuses(io), updateSessionStatuses(io)]).catch((error) =>
      logger.error({ err: error }, 'Maintenance job failed'),
    )
  run()
  const timer = setInterval(run, 60000)
  timer.unref()
  return () => clearInterval(timer)
}
