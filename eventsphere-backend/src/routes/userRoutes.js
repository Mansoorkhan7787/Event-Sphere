import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import { changePassword, updateMe, updatePreferences } from '../controllers/userController.js'

export const userRoutes = Router()
userRoutes.use(authenticate)
userRoutes.patch('/me', updateMe)
userRoutes.patch('/me/preferences', updatePreferences)
userRoutes.patch('/me/password', changePassword)
