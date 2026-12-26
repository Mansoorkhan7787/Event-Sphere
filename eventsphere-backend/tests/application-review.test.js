import { afterEach, describe, expect, it, vi } from 'vitest'
import { reviewApplication } from '../src/controllers/workflowController.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { Notification } from '../src/models/Notification.js'

afterEach(() => vi.restoreAllMocks())

describe('application review', () => {
  it('records a pending decision atomically and survives notification failure', async () => {
    const application = { _id: 'application', status: 'rejected', exhibitorId: { userId: 'user' } }
    const update = vi.spyOn(ExhibitorApplication, 'findOneAndUpdate').mockReturnValue({
      populate: vi.fn().mockResolvedValue(application),
    })
    vi.spyOn(Notification, 'create').mockRejectedValue(new Error('notification unavailable'))
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
    const next = vi.fn()
    await reviewApplication({
      params: { id: 'application' }, auth: { userId: 'admin' },
      body: { status: 'rejected', reason: '  Needs details  ' },
      app: { get: () => null }, log: { error: vi.fn() },
    }, res, next)
    expect(update.mock.calls[0][0]).toEqual({ _id: 'application', status: 'pending' })
    expect(update.mock.calls[0][1].$set.rejectionReason).toBe('Needs details')
    expect(res.json).toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it('rejects a second review so an approved allocation cannot be silently invalidated', async () => {
    vi.spyOn(ExhibitorApplication, 'findOneAndUpdate').mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    })
    vi.spyOn(ExhibitorApplication, 'exists').mockResolvedValue({ _id: 'application' })
    const next = vi.fn()
    await reviewApplication({
      params: { id: 'application' }, auth: { userId: 'admin' }, body: { status: 'rejected' },
    }, {}, next)
    expect(next.mock.calls[0][0].code).toBe('APPLICATION_ALREADY_REVIEWED')
  })
})
