import { Bookmark } from '../models/Bookmark.js'
import { EventRegistration, SessionRegistration } from '../models/Registrations.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { Notification } from '../models/Notification.js'

export async function notifyResourceChange(modelName, record, io) {
  let recipients = []
  let title
  let message
  if (modelName === 'Session') {
    const [bookmarks, registrations] = await Promise.all([
      Bookmark.find({ sessionId: record._id }).distinct('userId'),
      SessionRegistration.find({ sessionId: record._id, status: { $ne: 'cancelled' } }).distinct(
        'attendeeId',
      ),
    ])
    recipients = [...bookmarks, ...registrations]
    title = 'Session updated'
    message = `The session ${record.title} has been updated. Please check the schedule.`
  } else if (modelName === 'Expo') {
    const [attendees, profiles] = await Promise.all([
      EventRegistration.find({ expoId: record._id, status: 'confirmed' }).distinct('attendeeId'),
      ExhibitorApplication.find({ expoId: record._id, status: 'approved' }).distinct('exhibitorId'),
    ])
    recipients = [
      ...attendees,
      ...(await ExhibitorProfile.find({ _id: { $in: profiles } }).distinct('userId')),
    ]
    title = 'Expo updated'
    message = `${record.title} has been updated. Please review the event details.`
  } else return
  const unique = [...new Set(recipients.map(String))]
  if (!unique.length) return
  await Notification.insertMany(
    unique.map((userId) => ({
      userId,
      title,
      message,
      type: modelName === 'Session' ? 'scheduleUpdate' : 'eventUpdate',
      relatedEntityId: record._id,
      relatedEntityType: modelName,
    })),
  )
  for (const userId of unique)
    io?.to(`user:${userId}`).emit('notification:new', {
      type: modelName === 'Session' ? 'scheduleUpdate' : 'eventUpdate',
    })
}
