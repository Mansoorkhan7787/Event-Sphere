import crypto from 'node:crypto'
import pinoHttp from 'pino-http'
import { logger } from '../config/logger.js'

export const requestLogger = pinoHttp({
  logger,
  genReqId: (request, response) => {
    const requestId = request.headers['x-request-id'] || crypto.randomUUID()
    response.setHeader('x-request-id', requestId)
    return requestId
  },
  customLogLevel: (_request, response, error) =>
    error || response.statusCode >= 500 ? 'error' : response.statusCode >= 400 ? 'warn' : 'info',
  serializers: {
    req: (request) => ({
      id: request.id,
      method: request.method,
      url: request.url,
      remoteAddress: request.remoteAddress,
    }),
    res: (response) => ({ statusCode: response.statusCode }),
  },
})
