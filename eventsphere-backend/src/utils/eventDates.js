import { env } from '../config/env.js'

// Expo dates are stored as calendar dates. Keep the entire end date active in
// the configured event timezone and compare it with the stored UTC date label.
export function historyCutoff(now = new Date(), timezone = env.timezone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type) => parts.find((part) => part.type === type).value
  return new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00.000Z`)
}
