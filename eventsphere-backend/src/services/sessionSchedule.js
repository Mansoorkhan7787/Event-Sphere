import { Session } from '../models/Session.js'
import { conflict } from '../errors/AppError.js'
import { withBoothReservationLock } from './boothReservationLock.js'

// Serialize schedule changes per expo so overlapping requests cannot both succeed.
export function withSessionScheduleLock(expoId, action) {
  return withBoothReservationLock(expoId, 'session-schedule', action, 'The expo schedule is being updated. Please try again.')
}

export async function assertNoSessionOverlap(session, excludeId) {
  if (session.status === 'cancelled') return
  const overlap = await Session.exists({
    expoId: session.expoId,
    status: { $ne: 'cancelled' },
    startTime: { $lt: new Date(session.endTime) },
    endTime: { $gt: new Date(session.startTime) },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  })
  if (overlap) throw conflict('A session is already scheduled for this expo during the selected time. Please choose another time.', 'SESSION_TIME_CONFLICT')
}
