import { apiClient } from '../api/axiosClient'
import { endpoints } from '../api/endpoints'
import { env } from '../config/env'
import { events, exhibitors, resourceRows, sessions } from '../data/mockData'
import { exhibitorView, expoView } from '../adapters'

const delay = (value, ms = 220) => new Promise((resolve) => setTimeout(() => resolve(value), ms))
const collection = (rows) => ({
  success: true,
  data: rows,
  pagination: { page: 1, limit: rows.length, total: rows.length, totalPages: 1 },
})

export const eventService = {
  getCatalogue: async (params) => {
    const response = env.useMocks
      ? await delay(collection(events))
      : await apiClient.get('/catalogue/events', { params })
    return { ...response, data: response.data.map(expoView) }
  },
  getAll: async (params) => {
    const response = env.useMocks
      ? await delay(collection(events))
      : await apiClient.get(endpoints.events.root, { params })
    return { ...response, data: response.data.map(expoView) }
  },
  getAllForAnalytics: async () => {
    const response = env.useMocks ? await delay(collection(events)) : await getAllPages(endpoints.events.root, {})
    return { ...response, data: response.data.map(expoView) }
  },
  getById: async (id) => {
    const response = env.useMocks
      ? await delay({ success: true, data: events.find((item) => item.id === id) })
      : await apiClient.get(endpoints.events.detail(id))
    return { ...response, data: expoView(response.data) }
  },
  create: (payload) =>
    env.useMocks
      ? delay({ success: true, data: { id: `evt-${Date.now()}`, ...payload } })
      : apiClient.post(endpoints.events.root, payload),
  update: (id, payload) =>
    env.useMocks
      ? delay({ success: true, data: { id, ...payload } })
      : apiClient.patch(endpoints.events.detail(id), payload),
}

export const exhibitorService = {
  getAll: async (params = {}) => {
    const { eventId, ...filters } = params
    const response = env.useMocks
      ? await delay(collection(exhibitors))
      : await apiClient.get(
          eventId ? `/events/${encodeURIComponent(eventId)}/exhibitors` : '/catalogue/exhibitors',
          { params: filters },
        )
    return { ...response, data: response.data.map(exhibitorView) }
  },
  getById: async (id) => {
    const response = env.useMocks
      ? await delay({ success: true, data: exhibitors.find((item) => item.id === id) })
      : await apiClient.get(endpoints.exhibitors.detail(id))
    return { ...response, data: exhibitorView(response.data) }
  },
}

export const sessionService = {
  getByEvent: async (id) => {
    const response = env.useMocks
      ? await delay(collection(sessions))
      : await getAllPages('/sessions', { expoId: id })
    return {
      ...response,
      data: [...response.data].sort((a, b) => new Date(a.startTime) - new Date(b.startTime)).map((session) => ({
        ...session,
        id: session.id || session._id,
        type: session.sessionType || session.type,
        time: session.startTime
          ? new Date(session.startTime).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : session.time,
        end: session.endTime
          ? new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : session.end,
        speaker:
          session.speakers?.map((speaker) => speaker.fullName).join(', ') ||
          session.speaker ||
          'Speaker TBA',
        registered: session.registrationCount ?? session.registered ?? 0,
      })),
    }
  },
}

export const applicationService = {
  getAll: (params) =>
    env.useMocks
      ? delay(collection(resourceRows.applications))
      : apiClient.get(endpoints.applications.root, { params }),
  getById: (id) =>
    env.useMocks
      ? delay({ success: true, data: resourceRows.applications.find((item) => item.id === id) })
      : apiClient.get(endpoints.applications.detail(id)),
  create: (payload) =>
    env.useMocks
      ? delay(
          { success: true, data: { id: `APP-${Date.now()}`, status: 'pending', ...payload } },
          500,
        )
      : apiClient.post('/applications/submit', payload),
  review: (id, status, reason = '') =>
    apiClient.patch(`/applications/${id}/review`, { status, reason }),
}

export const registrationService = {
  getMyEvents: (expoId) =>
    apiClient.get('/registrations/events', { params: { expoId, status: 'confirmed' } }),
  registerEvent: (payload) =>
    env.useMocks
      ? delay(
          {
            success: true,
            data: { reference: `ES-${Date.now().toString().slice(-6)}`, ...payload },
          },
          500,
        )
      : apiClient.post(`/registrations/events/${payload.expoId}`),
  registerSession: (sessionId) => apiClient.post(`/registrations/sessions/${sessionId}`),
  toggleBookmark: (sessionId, reminderEnabled = true) =>
    apiClient.post(`/bookmarks/${sessionId}/toggle`, { reminderEnabled }),
}

const getAllPages = async (url, params) => {
  const first = await apiClient.get(url, { params: { ...params, page: 1, limit: 100 } })
  const pages = first.pagination?.pages || 1
  const booths = [...first.data]
  for (let page = 2; page <= pages; page += 1) {
    const response = await apiClient.get(url, { params: { ...params, page, limit: 100 } })
    booths.push(...response.data)
  }
  return { ...first, data: booths }
}

export const boothService = {
  getMyAllocated: () => getAllPages('/booths/mine', { status: 'confirmed' }),
  getMyForExpo: (expoId) => getAllPages('/booths/mine', { expoId }),
  getByEvent: (expoId) => getAllPages('/booths', { expoId }),
  getPendingReservations: (expoId) =>
    getAllPages('/booth-reservations', { expoId, status: 'pending' }),
  reserve: (expoId, boothId) => apiClient.post('/booth-reservations/reserve', { expoId, boothId }),
}

export const analyticsService = {
  summary: (expoId) => apiClient.get(`/analytics/expos/${expoId}/summary`),
}
