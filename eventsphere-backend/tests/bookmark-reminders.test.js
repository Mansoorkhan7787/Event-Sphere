import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBookmarkReminders } from '../src/jobs/maintenance.js'
import { Session } from '../src/models/Session.js'
import { Bookmark } from '../src/models/Bookmark.js'
import { Notification } from '../src/models/Notification.js'

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers() })
describe('bookmark reminders', () => {
  it('catches upcoming sessions and claims a reminder before sending it', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2030-01-01T10:00:00Z'))
    const findSessions = vi.spyOn(Session, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([{ _id: 'session', title: 'Workshop' }]) })
    vi.spyOn(Bookmark, 'find').mockResolvedValue([{ _id: 'bookmark', sessionId: 'session', userId: 'attendee' }])
    vi.spyOn(Bookmark, 'findOneAndUpdate').mockResolvedValue({ reminderSentAt: new Date() })
    const create = vi.spyOn(Notification, 'create').mockResolvedValue({})
    const emit = vi.fn()
    expect(await createBookmarkReminders({ to: () => ({ emit }) })).toBe(1)
    expect(findSessions.mock.calls[0][0].startTime).toEqual({ $gte: new Date('2030-01-01T10:00:00Z'), $lte: new Date('2030-01-01T10:30:00Z') })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'attendee', type: 'sessionReminder' }))
    expect(emit).toHaveBeenCalledWith('notification:new', { type: 'sessionReminder' })
  })
  it('does not send a duplicate if another worker claimed the bookmark', async () => {
    vi.spyOn(Session, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([{ _id: 'session' }]) })
    vi.spyOn(Bookmark, 'find').mockResolvedValue([{ _id: 'bookmark', sessionId: 'session' }])
    vi.spyOn(Bookmark, 'findOneAndUpdate').mockResolvedValue(null)
    const create = vi.spyOn(Notification, 'create')
    expect(await createBookmarkReminders()).toBe(0)
    expect(create).not.toHaveBeenCalled()
  })
})
