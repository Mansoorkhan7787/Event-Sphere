import { afterEach, describe, expect, it, vi } from 'vitest'
import { releaseBooth } from '../src/controllers/workflowController.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { BoothReservation } from '../src/models/BoothReservation.js'
import { Booth } from '../src/models/Booth.js'

afterEach(() => vi.restoreAllMocks())

describe('booth reservation authorization', () => {
  it('limits exhibitor release to their own profile before updating a booth', async () => {
    vi.spyOn(ExhibitorProfile, 'findOne').mockResolvedValue({ _id: 'owner-profile' })
    const lookup = vi.spyOn(BoothReservation, 'findOneAndUpdate').mockResolvedValue(null)
    const updateBooth = vi.spyOn(Booth, 'updateOne')
    const next = vi.fn()
    await releaseBooth({ auth: { userId: 'user', role: 'exhibitor' }, params: { id: 'other-reservation' } }, {}, next)
    expect(lookup.mock.calls[0][0]).toMatchObject({ _id: 'other-reservation', exhibitorId: 'owner-profile' })
    expect(next).toHaveBeenCalledOnce()
    expect(updateBooth).not.toHaveBeenCalled()
  })
  it('allows administrators to release active reservations', async () => {
    const lookup = vi.spyOn(BoothReservation, 'findOneAndUpdate').mockResolvedValue({ boothId: 'booth', expoId: 'expo' })
    vi.spyOn(Booth, 'updateOne').mockResolvedValue({})
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    await releaseBooth({ auth: { role: 'admin' }, params: { id: 'reservation' }, app: { get: () => null } }, response, vi.fn())
    expect(lookup.mock.calls[0][0]).not.toHaveProperty('exhibitorId')
    expect(response.status).toHaveBeenCalledWith(200)
  })
})
