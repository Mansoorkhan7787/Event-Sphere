import axios from 'axios'
import { env } from '../config/env'

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.requestTimeout,
  withCredentials: true,
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const request = error.config
    if (error.response?.status === 401 && !request?._retried && !request?.url?.includes('/auth/refresh') && !request?.url?.includes('/auth/login')) {
      request._retried = true
      try { await apiClient.post('/auth/refresh'); return apiClient(request) } catch { /* normalize the original authentication failure */ }
    }
    const normalized = {
      status: error.response?.status || 0,
      message: error.response?.data?.message || error.message || 'Unable to complete the request.',
      errors: error.response?.data?.errors || [],
      code: error.response?.data?.code || error.code,
    }
    return Promise.reject(normalized)
  },
)
