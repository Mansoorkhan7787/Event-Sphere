import { Expo } from '../models/Expo.js'

// Dates are stored as UTC calendar labels; the clock is read in the expo's timezone.
export function scheduledExpoStatus(expo, now = new Date()) {
  let parts
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: expo.timeZone || 'Asia/Karachi', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
  }
  const value = (name) => parts.find((part) => part.type === name).value
  const date = `${value('year')}-${value('month')}-${value('day')}`
  const time = `${value('hour')}:${value('minute')}`
  const start = new Date(expo.startDate).toISOString().slice(0, 10)
  const end = new Date(expo.endDate).toISOString().slice(0, 10)
  if (date < start || (date === start && expo.openingTime && time < expo.openingTime)) return 'published'
  if (date > end || (date === end && expo.closingTime && time >= expo.closingTime)) return 'completed'
  return 'ongoing'
}

export async function updateExpoStatuses(io, now = new Date()) {
  const expos = await Expo.find({ status: { $in: ['published', 'ongoing', 'completed'] } })
    .select('status startDate endDate openingTime closingTime timeZone')
  let changed = 0
  for (const expo of expos) {
    const status = scheduledExpoStatus(expo, now)
    if (status === expo.status) continue
    const result = await Expo.updateOne(
      { _id: expo._id, status: expo.status, startDate: expo.startDate, endDate: expo.endDate,
        openingTime: expo.openingTime, closingTime: expo.closingTime, timeZone: expo.timeZone },
      { $set: { status } },
    )
    if (result.modifiedCount) {
      changed += 1
      io?.emit('resource:changed', { resource: 'Expo', id: String(expo._id), action: 'updated' })
    }
  }
  return changed
}
