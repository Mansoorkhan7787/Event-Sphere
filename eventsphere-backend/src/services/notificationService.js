import { Notification } from '../models/Notification.js'

export async function notify({ userId, title, message, type, relatedEntityId, relatedEntityType }) {
  return Notification.create({ userId, title, message, type, relatedEntityId, relatedEntityType })
}
