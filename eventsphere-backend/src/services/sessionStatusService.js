import { Session } from '../models/Session.js'

export function scheduledSessionStatus(session, now = new Date()) {
  if (session.status === 'cancelled') return 'cancelled'
  if (now < new Date(session.startTime)) return 'scheduled'
  if (now < new Date(session.endTime)) return 'ongoing'
  return 'completed'
}

export async function updateSessionStatuses(io, now = new Date()) {
  const sessions = await Session.find({
    $or: [
      { status: 'scheduled', startTime: { $lte: now } },
      { status: 'ongoing', $or: [{ startTime: { $gt: now } }, { endTime: { $lte: now } }] },
      { status: 'completed', endTime: { $gt: now } },
    ],
  })
    .select('status startTime endTime expoId')
  for (const session of sessions) {
    const status = scheduledSessionStatus(session, now)
    if (status === session.status) continue
    const result = await Session.updateOne(
      { _id: session._id, status: session.status, startTime: session.startTime, endTime: session.endTime },
      { $set: { status } },
    )
    if (result.modifiedCount)
      io?.emit('resource:changed', { resource: 'Session', id: String(session._id), expoId: String(session.expoId), action: 'updated' })
  }
}
