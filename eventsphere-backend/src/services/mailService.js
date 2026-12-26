import nodemailer from 'nodemailer'
import { env } from '../config/env.js'
import { logger } from '../config/logger.js'

const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.password)
export const isMailConfigured = () =>
  env.mailTransport === 'gmail-api'
    ? Boolean(env.gmail.clientId && env.gmail.clientSecret && env.gmail.refreshToken && env.smtp.from)
    : smtpConfigured

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.password },
    })
  : null

async function sendUsingGmail({ to, subject, text, html }) {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.gmail.clientId,
      client_secret: env.gmail.clientSecret,
      refresh_token: env.gmail.refreshToken,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!tokenResponse.ok) throw new Error('Gmail authorization failed')
  const { access_token: accessToken } = await tokenResponse.json()
  if (!accessToken) throw new Error('Gmail authorization returned no access token')

  const message = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  })
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: message.message.toString('base64url') }),
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('Gmail could not accept the email')
  const result = await response.json()
  return { delivered: true, messageId: result.id }
}

export async function sendMail({ to, subject, text, html }) {
  if (!isMailConfigured()) {
    logger.warn('Email delivery is not configured; email was not sent')
    return { delivered: false, reason: 'MAIL_NOT_CONFIGURED' }
  }
  if (env.mailTransport === 'gmail-api') return sendUsingGmail({ to, subject, text, html })
  const info = await transporter.sendMail({ from: env.smtp.from, to, subject, text, html })
  return { delivered: true, messageId: info.messageId }
}

export const sendPasswordResetMail = (user, token) =>
  sendMail({
    to: user.email,
    subject: 'Reset your EventSphere password',
    text: `Reset your password: ${env.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`,
  })
