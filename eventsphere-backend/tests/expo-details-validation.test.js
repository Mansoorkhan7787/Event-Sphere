import { afterEach, describe, expect, it, vi } from 'vitest'
import { crudController } from '../src/controllers/crudFactory.js'
import { Expo } from '../src/models/Expo.js'
import { UploadedFile } from '../src/models/Technical.js'

afterEach(() => vi.restoreAllMocks())

describe('expo details validation', () => {
  it('rejects an expo image not uploaded by the organizer', async () => {
    vi.spyOn(UploadedFile, 'exists').mockResolvedValue(null)
    const create = vi.spyOn(Expo, 'create')
    const next = vi.fn()
    await crudController(Expo, { name: 'Expo' }).create({ auth: { userId: 'admin' }, body: { coverImageUrl: '/api/v1/uploads/507f1f77bcf86cd799439012' } }, {}, next)
    expect(next.mock.calls[0][0].code).toBe('INVALID_EXPO_IMAGE')
    expect(create).not.toHaveBeenCalled()
  })
  it('rejects a deadline after the expo starts even for direct API requests', async () => {
    const create = vi.spyOn(Expo, 'create')
    const next = vi.fn()
    await crudController(Expo, { name: 'Expo' }).create(
      {
        auth: { userId: 'admin' },
        body: {
          startDate: '2030-05-01',
          endDate: '2030-05-02',
          registrationDeadline: '2030-05-03',
        },
      },
      {},
      next,
    )
    expect(create).not.toHaveBeenCalled()
    expect(next.mock.calls[0][0].statusCode).toBe(400)
  })
})
