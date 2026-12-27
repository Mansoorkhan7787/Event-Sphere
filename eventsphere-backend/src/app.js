import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import mongoose from 'mongoose'
import fs from 'node:fs'
import YAML from 'yaml'
import swaggerUi from 'swagger-ui-express'
import { env } from './config/env.js'
import { requestLogger } from './middleware/requestContext.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { authRouter } from './routes/authRoutes.js'
import { domainRoutes } from './routes/domainRoutes.js'
import { workflowRoutes } from './routes/workflowRoutes.js'
import { messagingRoutes } from './routes/messagingRoutes.js'
import { notificationRoutes } from './routes/notificationRoutes.js'
import { uploadRoutes } from './routes/uploadRoutes.js'
import { userRoutes } from './routes/userRoutes.js'
import { historyRoutes } from './routes/historyRoutes.js'
import { eventCatalogueRoutes, globalCatalogueRoutes } from './routes/eventCatalogueRoutes.js'
import { forbidden } from './errors/AppError.js'
import { contactRoutes } from './routes/contactRoutes.js'

export const createApp = () => {
  const app = express()
  app.disable('x-powered-by')
  app.use(requestLogger)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({ origin: env.frontendUrl, credentials: true }))
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: false }))
  app.use(cookieParser())
  // Browsers send Origin on cross-site writes. Reject other origins before a
  // request can use the cross-site session cookies required by hosted clients.
  app.use((req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const origin = req.get('origin')
    if (
      (origin && origin !== env.frontendUrl) ||
      (!origin && req.get('sec-fetch-site') === 'cross-site')
    )
      return next(forbidden('Request origin is not allowed'))
    return next()
  })
  app.get('/health', (_req, res) =>
    res.json({
      success: true,
      message: 'EventSphere API is healthy',
      data: { uptime: process.uptime() },
    }),
  )
  app.get('/ready', (_req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.status(ready ? 200 : 503).json({
      success: ready,
      message: ready ? 'API is ready' : 'Database is not connected',
      data: { database: ready ? 'connected' : 'disconnected' },
    })
  })
  const openapi = YAML.parse(
    fs.readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8'),
  )
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(openapi, { customSiteTitle: 'EventSphere API Docs' }),
  )
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/contact', contactRoutes)
  app.use('/api/v1/conversations', messagingRoutes)
  app.use('/api/v1/notifications', notificationRoutes)
  app.use('/api/v1/uploads', uploadRoutes)
  app.use('/api/v1/users', userRoutes)
  app.use('/api/v1/history', historyRoutes)
  app.use('/api/v1/events', eventCatalogueRoutes)
  app.use('/api/v1/catalogue', globalCatalogueRoutes)
  app.use('/api/v1', workflowRoutes)
  app.use('/api/v1', domainRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
