import 'dotenv/config'
import { z } from 'zod'

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().optional().default(''),
  TEST_MONGODB_URI: z.string().optional().default(''),
  DB_NAME: z.string().min(1).default('eventsphere_db'),
  TEST_DB_NAME: z.string().min(1).default('eventsphere_test'),
  MONGODB_DNS_SERVERS: z.string().optional().default(''),
  SOCKET_MONGO_ADAPTER: booleanString.default('false'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(32).default('development-only-access-secret-change-me'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32).default('development-only-refresh-secret-change-me'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  COOKIE_SECURE: booleanString.default('false'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  MAIL_TRANSPORT: z.enum(['smtp', 'gmail-api']).default('smtp'),
  GMAIL_CLIENT_ID: z.string().optional().default(''),
  GMAIL_CLIENT_SECRET: z.string().optional().default(''),
  GMAIL_REFRESH_TOKEN: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('EventSphere <noreply@example.com>'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  MAX_IMAGE_SIZE_MB: z.coerce.number().positive().default(5),
  MAX_DOCUMENT_SIZE_MB: z.coerce.number().positive().default(10),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  APP_TIMEZONE: z.string().default('Asia/Karachi'),
  RESERVATION_TTL_MINUTES: z.coerce.number().int().positive().default(30),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(30),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')
  throw new Error(`Invalid backend environment configuration: ${details}`)
}

if (parsed.data.NODE_ENV === 'production') {
  if (!parsed.data.MONGODB_URI) throw new Error('MONGODB_URI is required in production')
  if (parsed.data.JWT_SECRET.includes('development-only'))
    throw new Error('JWT_SECRET must be replaced in production')
  if (parsed.data.JWT_REFRESH_SECRET.includes('development-only'))
    throw new Error('JWT_REFRESH_SECRET must be replaced in production')
}

export const env = Object.freeze({
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  mongodbUri:
    parsed.data.NODE_ENV === 'test'
      ? parsed.data.TEST_MONGODB_URI || parsed.data.MONGODB_URI
      : parsed.data.MONGODB_URI,
  dbName: parsed.data.NODE_ENV === 'test' ? parsed.data.TEST_DB_NAME : parsed.data.DB_NAME,
  mongodbDnsServers: parsed.data.MONGODB_DNS_SERVERS.split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  socketMongoAdapter: parsed.data.SOCKET_MONGO_ADAPTER,
  frontendUrl: parsed.data.FRONTEND_URL,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtAccessExpiry: parsed.data.JWT_ACCESS_EXPIRY,
  jwtRefreshSecret: parsed.data.JWT_REFRESH_SECRET,
  jwtRefreshExpiry: parsed.data.JWT_REFRESH_EXPIRY,
  cookieSecure: parsed.data.COOKIE_SECURE,
  cookieSameSite: parsed.data.COOKIE_SAME_SITE,
  smtp: {
    host: parsed.data.SMTP_HOST,
    port: parsed.data.SMTP_PORT,
    user: parsed.data.SMTP_USER,
    password: parsed.data.SMTP_PASSWORD,
    from: parsed.data.EMAIL_FROM,
  },
  mailTransport: parsed.data.MAIL_TRANSPORT,
  gmail: {
    clientId: parsed.data.GMAIL_CLIENT_ID,
    clientSecret: parsed.data.GMAIL_CLIENT_SECRET,
    refreshToken: parsed.data.GMAIL_REFRESH_TOKEN,
  },
  cloudinary: {
    cloudName: parsed.data.CLOUDINARY_CLOUD_NAME,
    apiKey: parsed.data.CLOUDINARY_API_KEY,
    apiSecret: parsed.data.CLOUDINARY_API_SECRET,
  },
  maxImageSizeMb: parsed.data.MAX_IMAGE_SIZE_MB,
  maxDocumentSizeMb: parsed.data.MAX_DOCUMENT_SIZE_MB,
  logLevel: parsed.data.LOG_LEVEL,
  timezone: parsed.data.APP_TIMEZONE,
  reservationTtlMinutes: parsed.data.RESERVATION_TTL_MINUTES,
  passwordResetTtlMinutes: parsed.data.PASSWORD_RESET_TTL_MINUTES,
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
})
