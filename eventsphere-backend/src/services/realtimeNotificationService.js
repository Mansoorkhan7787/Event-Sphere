import { User } from '../models/User.js'
import { Notification } from '../models/Notification.js'

export async function notifyAdministrators(io, { title, message, type, relatedEntityId, relatedEntityType }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean()
  if (!admins.length) return
  await Notification.insertMany(
    admins.map((admin) => ({ userId: admin._id, title, message, type, relatedEntityId, relatedEntityType })),
  )
  for (const admin of admins) io?.to(`user:${admin._id}`).emit('notification:new', { type })
}
