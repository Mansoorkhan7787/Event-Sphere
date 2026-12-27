import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import {
  myNotifications,
  readAllNotifications,
  readNotification,
} from '../controllers/notificationController.js'
export const notificationRoutes = Router()
notificationRoutes.use(authenticate)
notificationRoutes.get('/', myNotifications)
notificationRoutes.patch('/read-all', readAllNotifications)
notificationRoutes.patch('/:id/read', readNotification)
