import { apiClient } from '../api/axiosClient'
import { endpoints } from '../api/endpoints'
export const authService = {
  login: (input) => apiClient.post(endpoints.auth.login, input),
  register: (input) => apiClient.post(endpoints.auth.register, input),
  logout: () => apiClient.post(endpoints.auth.logout),
  me: () => apiClient.get(endpoints.auth.me),
  forgotPassword: (email) => apiClient.post(endpoints.auth.forgotPassword, { email }),
  resetPassword: (token, password) =>
    apiClient.post(endpoints.auth.resetPassword, { token, password }),
}
