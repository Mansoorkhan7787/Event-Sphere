import { apiClient } from '../api/axiosClient'
export const communicationService = {
  conversations: () => apiClient.get('/conversations'),
  messages: (id) => apiClient.get(`/conversations/${id}/messages`),
  send: (id, content) => apiClient.post(`/conversations/${id}/messages`, { content }),
  markConversationRead: (id) => apiClient.patch(`/conversations/${id}/read`),
  notifications: () => apiClient.get('/notifications'),
  readNotification: (id) => apiClient.patch(`/notifications/${id}/read`),
  readAllNotifications: () => apiClient.patch('/notifications/read-all'),
  feedback: (payload) => apiClient.post('/feedback', payload),
}
