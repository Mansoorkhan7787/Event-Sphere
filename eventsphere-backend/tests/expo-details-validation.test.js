import { afterEach, describe, expect, it, vi } from 'vitest'
import { crudController } from '../src/controllers/crudFactory.js'
import { Expo } from '../src/models/Expo.js'

afterEach(() => vi.restoreAllMocks())

describe('expo details validation', () => {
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
