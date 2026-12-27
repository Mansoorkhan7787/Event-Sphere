import mongoose from 'mongoose'
import dns from 'node:dns'
import { env } from './env.js'
import { logger } from './logger.js'

let ready = false

mongoose.connection.on('connected', () => {
  ready = true
})
mongoose.connection.on('disconnected', () => {
  ready = false
  logger.warn('MongoDB disconnected')
})
mongoose.connection.on('error', (error) => {
  logger.error({ err: error }, 'MongoDB connection error')
})

export async function connectDatabase() {
  if (!env.mongodbUri) {
    logger.warn('MongoDB is not configured; readiness will remain false')
    return false
  }
  if (mongoose.connection.readyState === 1) return true
  if (env.mongodbUri.startsWith('mongodb+srv://') && env.mongodbDnsServers.length)
    dns.setServers(env.mongodbDnsServers)
  try {
    await mongoose.connect(env.mongodbUri, {
      dbName: env.dbName,
      maxPoolSize: 20,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
  } catch (error) {
    ready = false
    if (env.isProduction) throw error
    logger.error({ err: error }, 'MongoDB unavailable; API started in degraded mode')
    return false
  }
  ready = true
  logger.info({ database: env.dbName }, 'MongoDB connected')
  return true
}

export function isDatabaseReady() {
  return ready && mongoose.connection.readyState === 1
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  ready = false
}
