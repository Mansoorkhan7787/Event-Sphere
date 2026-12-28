import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { eventHistory } from '../controllers/historyController.js'

export const historyRoutes = Router()
historyRoutes.get('/events', authenticate, authorize('admin', 'attendee', 'exhibitor'), eventHistory)
