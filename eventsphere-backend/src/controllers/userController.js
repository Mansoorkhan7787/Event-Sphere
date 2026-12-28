import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { User } from '../models/User.js'
import { AuthSession, UploadedFile } from '../models/Technical.js'
import { badRequest, notFound, unauthorized } from '../errors/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess, toPublicId } from '../utils/apiResponse.js'
import { escapedSearch } from '../utils/resourceSearch.js'

export const listUsers = asyncHandler(async (req, res) => {
  const role = req.query.role
  if (!['attendee', 'exhibitor'].includes(role)) throw badRequest('Select attendee or exhibitor')
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const filter = { role }
  if (req.query.accountId) {
    if (!mongoose.isValidObjectId(req.query.accountId)) throw badRequest('Invalid account identifier')
    filter._id = req.query.accountId
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const term = escapedSearch(req.query.search)
    filter.$or = ['fullName', 'email'].map((field) => ({
      [field]: { $regex: term, $options: 'i' },
    }))
  }
  if (req.query.status === 'active') filter.isActive = true
  else if (req.query.status === 'inactive') filter.isActive = false
  const [data, total] = await Promise.all([
    User.find(filter)
      .select('fullName email role isActive createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ])
  sendSuccess(res, { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

export const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw badRequest('Invalid account identifier')
  const user = await User.findOneAndDelete({
    _id: req.params.id,
    role: { $in: ['attendee', 'exhibitor'] },
  })
  if (!user) throw notFound('Account')
  req.app.get('io')?.in(`user:${user._id}`).disconnectSockets(true)
  sendSuccess(res, { message: 'Account deleted successfully' })
})

export const updateMe = asyncHandler(async (req, res) => {
  if (req.body.avatarUrl !== undefined && req.body.avatarUrl !== '') {
    const match =
      typeof req.body.avatarUrl === 'string' &&
      /^\/api\/v1\/uploads\/([a-f\d]{24})$/i.exec(req.body.avatarUrl)
    if (
      !match ||
      !(await UploadedFile.exists({
        _id: match[1],
        ownerId: req.auth.userId,
        category: 'avatar',
        isPublic: true,
      }))
    )
      throw badRequest('Please upload a valid profile photo first.', 'INVALID_AVATAR')
  }
  const allowed = Object.fromEntries(
    ['fullName', 'phone', 'avatarUrl']
      .filter((key) => req.body[key] !== undefined)
      .map((key) => [key, req.body[key]]),
  )
  const user = await User.findByIdAndUpdate(
    req.auth.userId,
    { $set: allowed },
    { new: true, runValidators: true },
  )
  sendSuccess(res, { message: 'Profile updated', data: toPublicId(user) })
})

export const updatePreferences = asyncHandler(async (req, res) => {
  const allowed = Object.fromEntries(
    ['theme', 'emailNotifications', 'pushNotifications', 'publicContactEnabled']
      .filter((key) => req.body[key] !== undefined)
      .map((key) => [`preferences.${key}`, req.body[key]]),
  )
  if (!Object.keys(allowed).length) throw badRequest('No supported preferences were supplied')
  const user = await User.findByIdAndUpdate(
    req.auth.userId,
    { $set: allowed },
    { new: true, runValidators: true },
  )
  sendSuccess(res, { message: 'Preferences updated', data: toPublicId(user) })
})

export const changePassword = asyncHandler(async (req, res) => {
  if (!req.body.currentPassword || !req.body.newPassword || req.body.newPassword.length < 10)
    throw badRequest('Current password and a new password of at least 10 characters are required')
  const user = await User.findById(req.auth.userId).select('+passwordHash')
  if (!user || !(await bcrypt.compare(req.body.currentPassword, user.passwordHash)))
    throw unauthorized('Current password is incorrect')
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12)
  await Promise.all([
    user.save(),
    AuthSession.updateMany(
      { userId: user._id, _id: { $ne: req.auth.sessionId }, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ),
  ])
  sendSuccess(res, { message: 'Password changed successfully' })
})
