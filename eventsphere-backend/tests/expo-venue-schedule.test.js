import { afterEach, describe, expect, it, vi } from 'vitest'
import { Expo } from '../src/models/Expo.js'
import { schedulesOverlap, withVenueScheduleLock } from '../src/services/expoVenueSchedule.js'

const base = { city: 'Karachi', venue: 'Expo Centre', startDate: '2030-05-10', endDate: '2030-05-10', openingTime: '09:00', closingTime: '12:00', status: 'draft' }
afterEach(() => vi.restoreAllMocks())

describe('venue schedule overlap', () => {
  it.each([
    [{ ...base, openingTime: '10:00', closingTime: '13:00' }, true],
    [{ ...base, openingTime: '12:00', closingTime: '14:00' }, false],
    [{ ...base, openingTime: '06:00', closingTime: '09:00' }, false],
    [{ ...base, startDate: '2030-05-11', endDate: '2030-05-11' }, false],
    [{ ...base, openingTime: '', closingTime: '' }, true],
    [{ ...base, startDate: '2030-05-09', endDate: '2030-05-11' }, true],
  ])('checks overlapping time windows', (other, overlaps) => {
    expect(schedulesOverlap(base, other)).toBe(overlaps)
  })
  it('rejects a matching venue, releases the lock, and preserves the exact message', async () => {
    const locks = {
      findOneAndUpdate: vi.fn(async (_filter, update) => update.$set),
      deleteOne: vi.fn().mockResolvedValue({ deletedCount: 1 }),
    }
    vi.spyOn(Expo.db, 'collection').mockReturnValue(locks)
    const find = vi.spyOn(Expo, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([base]) })
    const save = vi.fn()
    await expect(withVenueScheduleLock({ ...base, venue: '  EXPO   CENTRE  ' }, save)).rejects.toMatchObject({ message: 'An Expo is already scheduled at this venue during the selected date and time. Please select another time or venue.', code: 'EXPO_VENUE_CONFLICT' })
    expect(find.mock.calls[0][0].venue.test('Expo Centre')).toBe(true)
    expect(save).not.toHaveBeenCalled()
    expect(locks.deleteOne).toHaveBeenCalledOnce()
  })
  it('saves an available slot and excludes the record being edited', async () => {
    const locks = { findOneAndUpdate: vi.fn(async (_filter, update) => update.$set), deleteOne: vi.fn().mockResolvedValue({}) }
    vi.spyOn(Expo.db, 'collection').mockReturnValue(locks)
    const find = vi.spyOn(Expo, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([{ ...base, openingTime: '12:00', closingTime: '14:00' }]) })
    const save = vi.fn().mockResolvedValue('saved')
    expect(await withVenueScheduleLock(base, save, 'my-expo')).toBe('saved')
    expect(find.mock.calls[0][0]._id).toEqual({ $ne: 'my-expo' })
  })
})
