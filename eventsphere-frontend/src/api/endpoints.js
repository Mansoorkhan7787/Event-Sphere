export const endpoints = {
  auth: {
    register: '/auth/register', login: '/auth/login', logout: '/auth/logout',
    me: '/auth/me', forgotPassword: '/auth/forgot-password', resetPassword: '/auth/reset-password',
  },
  users: { me: '/users/me', password: '/users/me/password', preferences: '/users/me/preferences' },
  events: { root: '/events', detail: (id) => `/events/${id}`, publish: (id) => `/events/${id}/publish`, cancel: (id) => `/events/${id}/cancel` },
  exhibitors: { root: '/exhibitors', detail: (id) => `/exhibitors/${id}`, me: '/exhibitors/me' },
  applications: { root: '/applications', detail: (id) => `/applications/${id}`, approve: (id) => `/applications/${id}/approve`, reject: (id) => `/applications/${id}/reject` },
  booths: { byEvent: (id) => `/events/${id}/booths`, detail: (id) => `/booths/${id}`, reserve: (id) => `/booths/${id}/reserve`, reservations: '/booth-reservations' },
  floorPlan: (id) => `/events/${id}/floor-plan`,
  sessions: { byEvent: (id) => `/events/${id}/sessions`, detail: (id) => `/sessions/${id}` },
  products: { root: '/products', detail: (id) => `/products/${id}` },
  staff: { root: '/staff', detail: (id) => `/staff/${id}` },
  eventRegistrations: '/event-registrations',
  sessionRegistrations: '/session-registrations',
  bookmarks: '/bookmarks', conversations: '/conversations', notifications: '/notifications',
  analytics: '/analytics/dashboard', feedback: '/feedback', uploads: '/uploads',
}
