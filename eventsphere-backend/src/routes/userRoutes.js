import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import {
  changePassword,
  listUsers,
  updateMe,
  updatePreferences,
} from '../controllers/userController.js'

export const userRoutes = Router()
userRoutes.use(authenticate)
userRoutes.get('/', authorize('admin'), listUsers)
userRoutes.patch('/me', updateMe)
userRoutes.patch('/me/preferences', updatePreferences)
userRoutes.patch('/me/password', changePassword)
