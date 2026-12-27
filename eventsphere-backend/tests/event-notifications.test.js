import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifyResourceChange } from '../src/services/eventNotificationService.js'
import { Bookmark } from '../src/models/Bookmark.js'
import { SessionRegistration } from '../src/models/Registrations.js'
import { Notification } from '../src/models/Notification.js'

afterEach(() => vi.restoreAllMocks())

describe('schedule change notifications', () => {
  it('notifies each bookmarked or registered attendee once', async () => {
    vi.spyOn(Bookmark, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue(['user-a', 'user-b']),
    })
    vi.spyOn(SessionRegistration, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue(['user-a', 'user-c']),
    })
    const insert = vi.spyOn(Notification, 'insertMany').mockResolvedValue([])
    const emit = vi.fn()
    const io = { to: vi.fn(() => ({ emit })) }
    await notifyResourceChange('Session', { _id: 'session-id', title: 'Workshop' }, io)
    expect(insert).toHaveBeenCalledOnce()
    expect(insert.mock.calls[0][0].map((item) => item.userId)).toEqual([
      'user-a',
      'user-b',
      'user-c',
    ])
    expect(emit).toHaveBeenCalledTimes(3)
    expect(emit).toHaveBeenCalledWith('notification:new', { type: 'scheduleUpdate' })
  })
})
