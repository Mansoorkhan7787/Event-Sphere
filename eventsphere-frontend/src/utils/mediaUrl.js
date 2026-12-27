import { env } from '../config/env'

export function mediaUrl(url) {
  if (!url) return ''
  return url.startsWith('/api/')
    ? `${new URL(env.apiBaseUrl, window.location.origin).origin}${url}`
    : url
}
