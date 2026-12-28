import { afterEach, describe, expect, it, vi } from 'vitest'
import { crudController } from '../src/controllers/crudFactory.js'
import { Expo } from '../src/models/Expo.js'
import { Session } from '../src/models/Session.js'
import { Booth } from '../src/models/Booth.js'

afterEach(() => vi.restoreAllMocks())

describe('completed expos', () => {
  it.each([Session, Booth])('rejects new %s records after completion', async (Model) => {
    vi.spyOn(Expo, 'exists').mockResolvedValue({ _id: 'expo' })
    vi.spyOn(Expo, 'findById').mockResolvedValue({ status: 'completed' })
    const create = vi.spyOn(Model, 'create')
    const next = vi.fn()
    await crudController(Model, { name: Model.modelName }).create({ auth: { userId: 'admin' }, body: { expoId: 'expo' } }, {}, next)
    expect(next.mock.calls[0][0].code).toBe('EXPO_COMPLETED')
    expect(create).not.toHaveBeenCalled()
  })
  it('rejects creation if a published expo has ended before its status refreshes', async () => {
    vi.spyOn(Expo, 'exists').mockResolvedValue({ _id: 'expo' })
    vi.spyOn(Expo, 'findById').mockResolvedValue({ status: 'published', startDate: new Date('2000-01-01'), endDate: new Date('2000-01-02'), timeZone: 'Asia/Karachi' })
    const next = vi.fn()
    await crudController(Booth, { name: 'Booth' }).create({ auth: { userId: 'admin' }, body: { expoId: 'expo' } }, {}, next)
    expect(next.mock.calls[0][0].code).toBe('EXPO_COMPLETED')
  })
})
