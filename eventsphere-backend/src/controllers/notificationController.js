import { Notification } from '../models/Notification.js'
import { notFound } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'
export const myNotifications = asyncHandler(async (req, res) => sendSuccess(res, { data: await Notification.find({ userId: req.auth.userId }).sort('-createdAt').limit(100) }))
export const readNotification = asyncHandler(async (req, res) => {
  const data = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.auth.userId }, { $set: { isRead: true, readAt: new Date() } }, { new: true })
  if (!data) throw notFound('Notification')
  sendSuccess(res, { data })
})
export const readAllNotifications = asyncHandler(async (req, res) => { await Notification.updateMany({ userId: req.auth.userId, isRead: false }, { $set: { isRead: true, readAt: new Date() } }); sendSuccess(res, { message: 'All notifications marked as read' }) })
