import { Conversation, Message } from '../models/Messaging.js'
import { User } from '../models/User.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { badRequest, forbidden, notFound } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const member = (conversation, userId) => conversation.participants.some((id) => String(id) === userId)
async function canStartConversation(current, target, expoId) {
  if (current.role === 'admin' || target.role === 'admin') return true
  if (current.role === 'attendee' && target.role === 'exhibitor') {
    const profile = await ExhibitorProfile.findOne({ userId: target._id, publicContactEnabled: true })
    if (!profile) return false
    return !expoId || Boolean(await ExhibitorApplication.exists({ expoId, exhibitorId: profile._id, status: 'approved' }))
  }
  if (current.role === 'exhibitor' && target.role === 'exhibitor') {
    const profiles = await ExhibitorProfile.find({ userId: { $in: [current._id, target._id] } }).select('_id')
    if (profiles.length !== 2) return false
    const applications = await ExhibitorApplication.find({ exhibitorId: { $in: profiles.map((profile) => profile._id) }, status: 'approved', ...(expoId ? { expoId } : {}) }).select('expoId exhibitorId')
    return applications.some((left) => applications.some((right) => String(left.expoId) === String(right.expoId) && String(left.exhibitorId) !== String(right.exhibitorId)))
  }
  return false
}
export const listConversations = asyncHandler(async (req, res) => sendSuccess(res, { data: await Conversation.find({ participants: req.auth.userId }).sort('-lastMessageAt').populate('participants', 'fullName role avatarUrl') }))
export const createConversation = asyncHandler(async (req, res) => {
  if (!req.body.participantId || req.body.participantId === req.auth.userId) throw badRequest('A different participant is required')
  const target = await User.findById(req.body.participantId)
  if (!target?.isActive) throw notFound('Participant')
  if (!(await canStartConversation(req.user, target, req.body.expoId))) throw forbidden('This conversation is not permitted by the participants’ roles, expo relationship, or contact consent')
  const participants = [req.auth.userId, target._id]
  let conversation = await Conversation.findOne({ participants: { $all: participants, $size: 2 }, expoId: req.body.expoId || null })
  if (!conversation) conversation = await Conversation.create({ participants, expoId: req.body.expoId })
  sendSuccess(res, { statusCode: 201, data: conversation })
})
export const listMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
  if (!conversation) throw notFound('Conversation')
  if (!member(conversation, req.auth.userId)) throw forbidden()
  sendSuccess(res, { data: await Message.find({ conversationId: conversation._id }).sort('createdAt').limit(200) })
})
export const sendMessage = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
  if (!conversation) throw notFound('Conversation')
  if (!member(conversation, req.auth.userId)) throw forbidden()
  const message = await Message.create({ conversationId: conversation._id, senderId: req.auth.userId, content: req.body.content, messageType: req.body.messageType || 'text', attachmentId: req.body.attachmentId, readBy: [{ userId: req.auth.userId }] })
  conversation.lastMessageAt = new Date(); await conversation.save()
  req.app.get('io')?.to(`conversation:${conversation._id}`).emit('message:new', message)
  sendSuccess(res, { statusCode: 201, data: message })
})
export const markRead = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
  if (!conversation || !member(conversation, req.auth.userId)) throw forbidden()
  await Message.updateMany({ conversationId: conversation._id, 'readBy.userId': { $ne: req.auth.userId } }, { $push: { readBy: { userId: req.auth.userId, readAt: new Date() } } })
  sendSuccess(res, { message: 'Messages marked as read' })
})
