import { afterEach, describe, expect, it, vi } from 'vitest'
import { releaseBooth } from '../src/controllers/workflowController.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { BoothReservation } from '../src/models/BoothReservation.js'
import { Booth } from '../src/models/Booth.js'
import { Product } from '../src/models/Product.js'
import { Staff } from '../src/models/Staff.js'

afterEach(() => vi.restoreAllMocks())

describe('booth reservation authorization', () => {
  it('limits exhibitor release to their own profile before updating a booth', async () => {
    vi.spyOn(ExhibitorProfile, 'findOne').mockResolvedValue({ _id: 'owner-profile' })
    const lookup = vi.spyOn(BoothReservation, 'findOneAndUpdate').mockResolvedValue(null)
    const updateBooth = vi.spyOn(Booth, 'updateOne')
    const next = vi.fn()
    await releaseBooth(
      { auth: { userId: 'user', role: 'exhibitor' }, params: { id: 'other-reservation' } },
      {},
      next,
    )
    expect(lookup.mock.calls[0][0]).toMatchObject({
      _id: 'other-reservation',
      exhibitorId: 'owner-profile',
    })
    expect(next).toHaveBeenCalledOnce()
    expect(updateBooth).not.toHaveBeenCalled()
  })
  it('allows administrators to release active reservations', async () => {
    const lookup = vi
      .spyOn(BoothReservation, 'findOneAndUpdate')
      .mockResolvedValue({ boothId: 'booth', expoId: 'expo', exhibitorId: 'profile' })
    vi.spyOn(Booth, 'updateOne').mockResolvedValue({})
    const products = vi.spyOn(Product, 'updateMany').mockResolvedValue({})
    const staff = vi.spyOn(Staff, 'updateMany').mockResolvedValue({})
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    await releaseBooth(
      { auth: { role: 'admin' }, params: { id: 'reservation' }, app: { get: () => null } },
      response,
      vi.fn(),
    )
    expect(lookup.mock.calls[0][0]).not.toHaveProperty('exhibitorId')
    expect(response.status).toHaveBeenCalledWith(200)
    expect(products).toHaveBeenCalledWith(
      { exhibitorId: 'profile', boothId: 'booth' },
      { $unset: { boothId: 1 } },
    )
    expect(staff).toHaveBeenCalledWith(
      { exhibitorId: 'profile', boothId: 'booth' },
      { $unset: { boothId: 1 } },
    )
  })
})
