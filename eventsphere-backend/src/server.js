import http from 'node:http'
import { Server } from 'socket.io'
import { createAdapter } from '@socket.io/mongo-adapter'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'
import { logger } from './config/logger.js'
import { startMaintenanceJobs } from './jobs/maintenance.js'

const app = createApp()
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: env.frontendUrl, credentials: true } })
app.set('io', io)

io.use((socket, next) => {
  try {
    const cookieToken = socket.handshake.headers.cookie?.split(';').map((value) => value.trim()).find((value) => value.startsWith('accessToken='))?.slice('accessToken='.length)
    const token = socket.handshake.auth?.token || cookieToken
    if (!token) return next(new Error('Authentication required'))
    socket.auth = jwt.verify(token, env.jwtSecret, { issuer: 'eventsphere-api', audience: 'eventsphere-web' })
    next()
  } catch { next(new Error('Invalid session')) }
})
io.on('connection', (socket) => {
  socket.join(`user:${socket.auth.sub}`)
  socket.on('conversation:join', (id) => socket.join(`conversation:${id}`))
  socket.on('message:typing', ({ conversationId, typing }) => socket.to(`conversation:${conversationId}`).emit('message:typing', { userId: socket.auth.sub, typing }))
})

const databaseConnected = await connectDatabase()
if (databaseConnected && env.socketMongoAdapter) {
  const events = mongoose.connection.db.collection('socket_io_adapter_events')
  await events.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })
  io.adapter(createAdapter(events, { addCreatedAtField: true }))
  logger.info('Socket.IO Mongo adapter enabled for multi-instance fan-out')
}
const stopJobs = databaseConnected ? startMaintenanceJobs(logger) : () => {}
server.listen(env.port, () => logger.info({ port: env.port, frontend: env.frontendUrl }, 'EventSphere API listening'))

async function shutdown(signal) {
  logger.info({ signal }, 'Graceful shutdown started')
  stopJobs()
  io.close()
  server.close(async () => { await disconnectDatabase(); process.exit(0) })
  setTimeout(() => process.exit(1), 10000).unref()
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
