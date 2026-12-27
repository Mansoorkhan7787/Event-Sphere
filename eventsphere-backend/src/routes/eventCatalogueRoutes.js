import { Router } from 'express'
import { optionalAuthenticate } from '../middleware/auth.js'
import {
  eventExhibitors,
  eventExhibitorProducts,
  globalExhibitors,
  globalEvents,
} from '../controllers/eventCatalogueController.js'

export const eventCatalogueRoutes = Router()
eventCatalogueRoutes.get('/:eventId/exhibitors', optionalAuthenticate, eventExhibitors)
eventCatalogueRoutes.get(
  '/:eventId/exhibitors/:exhibitorId/products',
  optionalAuthenticate,
  eventExhibitorProducts,
)
export const globalCatalogueRoutes = Router()
globalCatalogueRoutes.get('/exhibitors', globalExhibitors)
globalCatalogueRoutes.get('/events', globalEvents)
