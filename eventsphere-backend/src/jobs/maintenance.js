import { BoothReservation } from '../models/BoothReservation.js'
import { Booth } from '../models/Booth.js'
import { Bookmark } from '../models/Bookmark.js'
import { Session } from '../models/Session.js'
import { Notification } from '../models/Notification.js'

export async function expireReservations() {
  const expired = await BoothReservation.find({ status: 'pending', expiresAt: { $lte: new Date() } })
  if (!expired.length) return 0
  await BoothReservation.updateMany({ _id: { $in: expired.map((item) => item._id) } }, { $set: { status: 'expired' } })
  await Booth.updateMany({ _id: { $in: expired.map((item) => item.boothId) }, status: 'reserved' }, { $set: { status: 'available' } })
  return expired.length
}

export async function createBookmarkReminders() {
  const from = new Date(Date.now() + 25 * 60000), to = new Date(Date.now() + 35 * 60000)
  const sessions = await Session.find({ startTime: { $gte: from, $lte: to }, status: 'scheduled' }).select('_id title')
  const bookmarks = await Bookmark.find({ sessionId: { $in: sessions.map((s) => s._id) }, reminderEnabled: true, reminderSentAt: null })
  for (const bookmark of bookmarks) {
    const session = sessions.find((item) => String(item._id) === String(bookmark.sessionId))
    await Notification.create({ userId: bookmark.userId, title: 'Session starting soon', message: `${session.title} starts in about 30 minutes.`, type: 'sessionReminder', relatedEntityId: session._id, relatedEntityType: 'Session' })
    bookmark.reminderSentAt = new Date(); await bookmark.save()
  }
  return bookmarks.length
}

export function startMaintenanceJobs(logger) {
  const run = () => Promise.all([expireReservations(), createBookmarkReminders()]).catch((error) => logger.error({ err: error }, 'Maintenance job failed'))
  run()
  const timer = setInterval(run, 60000)
  timer.unref()
  return () => clearInterval(timer)
}
