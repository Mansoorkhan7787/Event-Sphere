import { afterEach, describe, expect, it, vi } from 'vitest'
import { allocateBooth } from '../src/controllers/workflowController.js'
import { expireReservations } from '../src/jobs/maintenance.js'
import { BoothReservation } from '../src/models/BoothReservation.js'
import { Booth } from '../src/models/Booth.js'

afterEach(() => vi.restoreAllMocks())

describe('booth allocation consistency', () => {
  it('does not release a reservation that was confirmed during expiry processing', async () => {
    vi.spyOn(BoothReservation, 'find').mockResolvedValue([
      { _id: 'reservation', boothId: 'booth', expoId: 'expo' },
    ])
    vi.spyOn(BoothReservation, 'findOneAndUpdate').mockResolvedValue(null)
    const update = vi.spyOn(Booth, 'updateOne')
    expect(await expireReservations()).toBe(0)
    expect(update).not.toHaveBeenCalled()
  })

  it('reverts a confirmation if the reserved booth cannot be allocated', async () => {
    vi.spyOn(BoothReservation, 'findOneAndUpdate').mockResolvedValue({
      _id: 'reservation',
      boothId: 'booth',
      expoId: 'expo',
      exhibitorId: 'exhibitor',
    })
    vi.spyOn(Booth, 'updateOne').mockResolvedValue({ matchedCount: 0 })
    const rollback = vi.spyOn(BoothReservation, 'updateOne').mockResolvedValue({ matchedCount: 1 })
    const next = vi.fn()
    await allocateBooth({ auth: { userId: 'admin' }, params: { id: 'reservation' } }, {}, next)
    expect(rollback).toHaveBeenCalledWith(
      { _id: 'reservation', status: 'confirmed', allocatedBy: 'admin' },
      { $set: { status: 'pending' }, $unset: { allocatedAt: 1, allocatedBy: 1 } },
    )
    expect(next.mock.calls[0][0].code).toBe('BOOTH_UNAVAILABLE')
  })
})
