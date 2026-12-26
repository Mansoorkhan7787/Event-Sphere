import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { boothService } from '../services'

afterEach(() => vi.restoreAllMocks())

describe('floor plan data', () => {
  it('loads every booth page for the selected expo', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: [{ id: 'first' }], pagination: { pages: 2 } })
      .mockResolvedValueOnce({ data: [{ id: 'second' }], pagination: { pages: 2 } })
    const result = await boothService.getByEvent('expo-1')
    expect(result.data.map((booth) => booth.id)).toEqual(['first', 'second'])
    expect(get).toHaveBeenNthCalledWith(2, '/booths', {
      params: { expoId: 'expo-1', page: 2, limit: 100 },
    })
  })
})
