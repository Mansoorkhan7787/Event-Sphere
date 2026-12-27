import { Notification } from '../models/Notification.js'
import { notFound } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
export const myNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const unreadFilter = { userId: req.auth.userId, isRead: false }
  const filter = req.query.filter === 'unread' ? unreadFilter : { userId: req.auth.userId }
  const [data, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments(unreadFilter),
  ])
  sendSuccess(res, {
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit), unreadCount },
  })
})
export const readNotification = asyncHandler(async (req, res) => {
  const data = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.auth.userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true },
  )
  if (!data) throw notFound('Notification')
  req.app.get('io')?.to(`user:${req.auth.userId}`).emit('notification:changed')
  sendSuccess(res, { data })
})
export const readAllNotifications = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.auth.userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
  )
  req.app.get('io')?.to(`user:${req.auth.userId}`).emit('notification:changed')
  sendSuccess(res, { message: 'All notifications marked as read' })
})
