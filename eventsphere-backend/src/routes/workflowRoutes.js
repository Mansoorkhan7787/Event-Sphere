import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { downloadTicket } from '../controllers/ticketController.js'
import { forbidden } from '../errors/AppError.js'
import {
  allocateBooth,
  assignBoothToApplication,
  analyticsReport,
  analyticsSummary,
  cancelExpoRegistration,
  myBooths,
  myProfile,
  recordBoothVisit,
  registerForExpo,
  registerForSession,
  releaseBooth,
  reviewApplication,
  submitApplication,
  toggleBookmark,
  upsertMyProfile,
} from '../controllers/workflowController.js'
export const workflowRoutes = Router()
workflowRoutes.get('/profile/me', authenticate, authorize('exhibitor'), myProfile)
workflowRoutes.put('/profile/me', authenticate, authorize('exhibitor'), upsertMyProfile)
workflowRoutes.get('/booths/mine', authenticate, authorize('exhibitor'), myBooths)
workflowRoutes.post('/applications/submit', authenticate, authorize('exhibitor'), submitApplication)
workflowRoutes.patch(
  '/applications/:id/review',
  authenticate,
  authorize('admin'),
  reviewApplication,
)
workflowRoutes.post('/applications/:id/allocate-booth', authenticate, authorize('admin'), assignBoothToApplication)
workflowRoutes.post(
  '/booth-reservations/reserve',
  authenticate,
  authorize('exhibitor'),
  (_req, _res, next) => next(forbidden('Booths are assigned by the organizer.')),
)
workflowRoutes.patch(
  '/booth-reservations/:id/allocate',
  authenticate,
  authorize('admin'),
  allocateBooth,
)
workflowRoutes.patch(
  '/booth-reservations/:id/release',
  authenticate,
  authorize('admin'),
  releaseBooth,
)
workflowRoutes.post(
  '/registrations/events/:expoId',
  authenticate,
  authorize('attendee'),
  registerForExpo,
)
workflowRoutes.get('/registrations/events/:id/ticket', authenticate, authorize('attendee'), downloadTicket)
workflowRoutes.delete(
  '/registrations/events/:id',
  authenticate,
  authorize('attendee'),
  cancelExpoRegistration,
)
workflowRoutes.post(
  '/registrations/sessions/:sessionId',
  authenticate,
  authorize('attendee'),
  registerForSession,
)
workflowRoutes.post(
  '/bookmarks/:sessionId/toggle',
  authenticate,
  authorize('attendee'),
  toggleBookmark,
)
workflowRoutes.post(
  '/analytics/booths/:boothId/visit',
  authenticate,
  authorize('attendee'),
  recordBoothVisit,
)
workflowRoutes.get(
  '/analytics/expos/:expoId/summary',
  authenticate,
  authorize('admin'),
  analyticsSummary,
)
workflowRoutes.get(
  '/analytics/expos/:expoId/report.csv',
  authenticate,
  authorize('admin'),
  analyticsReport,
)
