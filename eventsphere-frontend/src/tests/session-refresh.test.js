import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'

const originalAdapter = apiClient.defaults.adapter
afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})

describe('session refresh', () => {
  it('shares one refresh when several requests expire together', async () => {
    let refreshed = false
    const refresh = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      refreshed = true
    })
    apiClient.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') {
        await refresh()
        return { data: { success: true }, status: 200, statusText: 'OK', headers: {}, config }
      }
      if (!refreshed) throw { config, response: { status: 401, data: { message: 'Expired' } } }
      return { data: { success: true }, status: 200, statusText: 'OK', headers: {}, config }
    }

    const results = await Promise.all([
      apiClient.get('/events'),
      apiClient.get('/notifications'),
      apiClient.get('/bookmarks'),
    ])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(results.every((result) => result.success)).toBe(true)
  })
})
