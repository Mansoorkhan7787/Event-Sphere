import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import {
  createConversation,
  listConversations,
  listMessages,
  listRecipients,
  markRead,
  sendMessage,
} from '../controllers/messagingController.js'
export const messagingRoutes = Router()
messagingRoutes.use(authenticate)
messagingRoutes.get('/', listConversations)
messagingRoutes.get('/recipients', listRecipients)
messagingRoutes.post('/', createConversation)
messagingRoutes.get('/:id/messages', listMessages)
messagingRoutes.post('/:id/messages', sendMessage)
messagingRoutes.patch('/:id/read', markRead)
