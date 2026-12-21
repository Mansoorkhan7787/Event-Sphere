import nodemailer from 'nodemailer'
import { env } from '../config/env.js'
import { logger } from '../config/logger.js'

const configured = Boolean(env.smtp.host && env.smtp.user && env.smtp.password)
const transporter = configured ? nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465, auth: { user: env.smtp.user, pass: env.smtp.password } }) : null

export async function sendMail({ to, subject, text, html }) {
  if (!configured) {
    logger.warn({ to, subject }, 'SMTP is not configured; email was not sent')
    return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' }
  }
  const info = await transporter.sendMail({ from: env.smtp.from, to, subject, text, html })
  return { delivered: true, messageId: info.messageId }
}

export const sendPasswordResetMail = (user, token) => sendMail({
  to: user.email,
  subject: 'Reset your EventSphere password',
  text: `Reset your password: ${env.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`,
})
