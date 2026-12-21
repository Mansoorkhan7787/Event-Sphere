import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { AuthSession } from '../models/Technical.js'
import { badRequest, unauthorized } from '../errors/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess, toPublicId } from '../utils/apiResponse.js'

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = Object.fromEntries(['fullName', 'phone', 'avatarUrl'].filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]))
  const user = await User.findByIdAndUpdate(req.auth.userId, { $set: allowed }, { new: true, runValidators: true })
  sendSuccess(res, { message: 'Profile updated', data: toPublicId(user) })
})

export const updatePreferences = asyncHandler(async (req, res) => {
  const allowed = Object.fromEntries(['theme', 'emailNotifications', 'pushNotifications', 'publicContactEnabled'].filter((key) => req.body[key] !== undefined).map((key) => [`preferences.${key}`, req.body[key]]))
  if (!Object.keys(allowed).length) throw badRequest('No supported preferences were supplied')
  const user = await User.findByIdAndUpdate(req.auth.userId, { $set: allowed }, { new: true, runValidators: true })
  sendSuccess(res, { message: 'Preferences updated', data: toPublicId(user) })
})

export const changePassword = asyncHandler(async (req, res) => {
  if (!req.body.currentPassword || !req.body.newPassword || req.body.newPassword.length < 10) throw badRequest('Current password and a new password of at least 10 characters are required')
  const user = await User.findById(req.auth.userId).select('+passwordHash')
  if (!user || !(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) throw unauthorized('Current password is incorrect')
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12)
  await Promise.all([user.save(), AuthSession.updateMany({ userId: user._id, _id: { $ne: req.auth.sessionId }, revokedAt: null }, { $set: { revokedAt: new Date() } })])
  sendSuccess(res, { message: 'Password changed successfully' })
})
