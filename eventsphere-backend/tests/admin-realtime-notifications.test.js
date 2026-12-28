import { afterEach, expect, it, vi } from 'vitest'
import { User } from '../src/models/User.js'
import { Notification } from '../src/models/Notification.js'
import { notifyAdministrators } from '../src/services/realtimeNotificationService.js'

afterEach(() => vi.restoreAllMocks())

it('stores and emits notifications only for active administrators', async () => {
  const lean = vi.fn().mockResolvedValue([{ _id: 'admin-1' }, { _id: 'admin-2' }])
  const select = vi.fn().mockReturnValue({ lean })
  const find = vi.spyOn(User, 'find').mockReturnValue({ select })
  const insert = vi.spyOn(Notification, 'insertMany').mockResolvedValue([])
  const emit = vi.fn()
  const to = vi.fn(() => ({ emit }))
  await notifyAdministrators(
    { to },
    { title: 'New application', message: 'Please review.', type: 'applicationSubmitted', relatedEntityId: '507f1f77bcf86cd799439012', relatedEntityType: 'ExhibitorApplication' },
  )
  expect(find).toHaveBeenCalledWith({ role: 'admin', isActive: true })
  expect(insert.mock.calls[0][0].map((item) => item.userId)).toEqual(['admin-1', 'admin-2'])
  expect(insert.mock.calls[0][0][0]).toMatchObject({ relatedEntityId: '507f1f77bcf86cd799439012', relatedEntityType: 'ExhibitorApplication' })
  expect(to.mock.calls.map(([room]) => room)).toEqual(['user:admin-1', 'user:admin-2'])
  expect(emit).toHaveBeenCalledTimes(2)
})
