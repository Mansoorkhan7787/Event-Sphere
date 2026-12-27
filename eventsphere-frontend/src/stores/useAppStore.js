import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { conversationsSeed, notificationsSeed } from '../data/mockData'
import { authService } from '../services/authService'
import { connectSocket, disconnectSocket } from '../sockets/socketClient'

const demoUsers = {
  admin: {
    id: 'u-admin',
    name: 'Areeba Shah',
    email: 'organizer@demo.eventsphere.test',
    role: 'admin',
    initials: 'AS',
  },
  exhibitor: {
    id: 'u-exhibitor',
    name: 'Hassan Malik',
    email: 'exhibitor@demo.eventsphere.test',
    role: 'exhibitor',
    initials: 'HM',
    company: 'Nexora Systems',
  },
  attendee: {
    id: 'u-attendee',
    name: 'Sara Khan',
    email: 'attendee@demo.eventsphere.test',
    role: 'attendee',
    initials: 'SK',
  },
}

export const useAppStore = create(
  persist(
    (set, get) => ({
      theme: 'system',
      sidebarOpen: true,
      currentUser: null,
      notifications: notificationsSeed,
      conversations: conversationsSeed,
      bookmarks: ['s2'],
      registrations: ['global-tech-2027'],
      selectedBooth: null,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      loginAs: (role) => set({ currentUser: demoUsers[role] || demoUsers.attendee }),
      login: async (credentials) => {
        const response = await authService.login(credentials)
        const user = response.data.user
        set({ currentUser: { ...user, name: user.fullName } })
        connectSocket()
        return user
      },
      registerAccount: async (input) => {
        const response = await authService.register(input)
        const user = response.data.user
        set({ currentUser: { ...user, name: user.fullName } })
        connectSocket()
        return user
      },
      restoreSession: async () => {
        try {
          const response = await authService.me()
          const user = response.data
          set({ currentUser: { ...user, name: user.fullName } })
          connectSocket()
          return user
        } catch {
          set({ currentUser: null })
          return null
        }
      },
      logout: async () => {
        try {
          await authService.logout()
        } catch {
          /* session may already be expired */
        }
        disconnectSocket()
        set({ currentUser: null, selectedBooth: null })
      },
      markRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        })),
      markAllRead: () =>
        set((state) => ({
          notifications: state.notifications.map((item) => ({ ...item, read: true })),
        })),
      toggleBookmark: (id) =>
        set((state) => ({
          bookmarks: state.bookmarks.includes(id)
            ? state.bookmarks.filter((item) => item !== id)
            : [...state.bookmarks, id],
        })),
      registerEvent: (id) =>
        set((state) => ({
          registrations: state.registrations.includes(id)
            ? state.registrations
            : [...state.registrations, id],
        })),
      selectBooth: (booth) => set({ selectedBooth: booth }),
      sendMessage: (conversationId, text) =>
        set((state) => ({
          conversations: state.conversations.map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: [
                    ...conversation.messages,
                    { id: `m-${Date.now()}`, mine: true, text, time: 'Now' },
                  ],
                }
              : conversation,
          ),
        })),
      unreadCount: () => get().notifications.filter((item) => !item.read).length,
    }),
    {
      name: 'eventsphere-ui',
      partialize: (state) => ({
        theme: state.theme,
        currentUser: state.currentUser,
        bookmarks: state.bookmarks,
        registrations: state.registrations,
      }),
    },
  ),
)

export { demoUsers }
