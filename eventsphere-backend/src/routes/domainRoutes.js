import { Router } from 'express'
import { resourceRoutes } from './resourceRoutes.js'
import { Expo } from '../models/Expo.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { Booth } from '../models/Booth.js'
import { BoothReservation } from '../models/BoothReservation.js'
import { Product } from '../models/Product.js'
import { Staff } from '../models/Staff.js'
import { Session } from '../models/Session.js'
import { EventRegistration, SessionRegistration } from '../models/Registrations.js'
import { Bookmark } from '../models/Bookmark.js'
import { Feedback } from '../models/Feedback.js'
import { Notification } from '../models/Notification.js'

export const domainRoutes = Router()
domainRoutes.use(
  '/events',
  resourceRoutes(Expo, {
    name: 'Expo',
    publicRead: true,
    filters: ['status', 'category', 'city'],
    writeRoles: ['admin'],
  }),
)
domainRoutes.use(
  '/exhibitors',
  resourceRoutes(ExhibitorProfile, {
    name: 'Exhibitor profile',
    publicRead: true,
    filters: ['industry'],
    writeRoles: ['admin'],
  }),
)
domainRoutes.use(
  '/applications',
  resourceRoutes(ExhibitorApplication, {
    name: 'Application',
    filters: ['expoId', 'exhibitorId', 'status'],
    readOnly: true,
    writeRoles: ['admin'],
    exhibitorOwned: true,
  }),
)
domainRoutes.use(
  '/booths',
  resourceRoutes(Booth, {
    name: 'Booth',
    publicRead: true,
    filters: ['expoId', 'hallId', 'status', 'category'],
    writeRoles: ['admin'],
  }),
)
domainRoutes.use(
  '/booth-reservations',
  resourceRoutes(BoothReservation, {
    name: 'Booth reservation',
    filters: ['expoId', 'boothId', 'exhibitorId', 'status'],
    readOnly: true,
    writeRoles: ['admin'],
    exhibitorOwned: true,
  }),
)
domainRoutes.use(
  '/products',
  resourceRoutes(Product, {
    name: 'Product',
    publicRead: true,
    filters: ['exhibitorId', 'boothId', 'category', 'isPublished'],
    writeRoles: ['admin', 'exhibitor'],
    exhibitorOwned: true,
  }),
)
domainRoutes.use(
  '/staff',
  resourceRoutes(Staff, {
    name: 'Staff member',
    filters: ['exhibitorId', 'boothId', 'isActive'],
    writeRoles: ['admin', 'exhibitor'],
    exhibitorOwned: true,
  }),
)
domainRoutes.use(
  '/sessions',
  resourceRoutes(Session, {
    name: 'Session',
    publicRead: true,
    filters: ['expoId', 'sessionType', 'status'],
    writeRoles: ['admin'],
  }),
)
domainRoutes.use(
  '/registrations/events',
  resourceRoutes(EventRegistration, {
    name: 'Event registration',
    filters: ['expoId', 'attendeeId', 'status'],
    writeRoles: ['admin'],
    ownerField: 'attendeeId',
  }),
)
domainRoutes.use(
  '/registrations/sessions',
  resourceRoutes(SessionRegistration, {
    name: 'Session registration',
    filters: ['sessionId', 'attendeeId', 'status'],
    writeRoles: ['admin'],
    ownerField: 'attendeeId',
  }),
)
domainRoutes.use(
  '/bookmarks',
  resourceRoutes(Bookmark, {
    name: 'Bookmark',
    filters: ['userId', 'sessionId'],
    writeRoles: ['admin'],
    ownerField: 'userId',
  }),
)
domainRoutes.use(
  '/feedback',
  resourceRoutes(Feedback, {
    name: 'Feedback',
    filters: ['expoId', 'userId', 'status', 'category'],
    writeRoles: ['admin', 'attendee', 'exhibitor'],
    changeRoles: ['admin'],
    ownerField: 'userId',
  }),
)
domainRoutes.use(
  '/notifications',
  resourceRoutes(Notification, {
    name: 'Notification',
    filters: ['userId', 'isRead', 'type'],
    writeRoles: ['admin'],
  }),
)
