import { describe, expect, it } from 'vitest'
import { scheduledExpoStatus } from '../src/services/expoStatusService.js'

describe('automatic expo status', () => {
  const expo = {
    startDate: '2030-05-10', endDate: '2030-05-11',
    openingTime: '09:00', closingTime: '18:00', timeZone: 'Asia/Karachi',
  }
  it.each([
    ['2030-05-10T03:59:00Z', 'published'],
    ['2030-05-10T04:00:00Z', 'ongoing'],
    ['2030-05-11T12:59:00Z', 'ongoing'],
    ['2030-05-11T13:00:00Z', 'completed'],
  ])('calculates %s as %s in the expo timezone', (now, status) => {
    expect(scheduledExpoStatus(expo, new Date(now))).toBe(status)
  })
  it('keeps an expo without closing time ongoing through its last calendar day', () => {
    expect(scheduledExpoStatus({ ...expo, closingTime: '' }, new Date('2030-05-11T18:59:00Z'))).toBe('ongoing')
    expect(scheduledExpoStatus({ ...expo, closingTime: '' }, new Date('2030-05-11T19:00:00Z'))).toBe('completed')
  })
})
