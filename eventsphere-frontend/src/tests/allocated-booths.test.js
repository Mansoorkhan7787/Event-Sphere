import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { boothService } from '../services'

afterEach(() => vi.restoreAllMocks())
describe('allocated booth selection', () => {
  it('loads every confirmed booth page', async () => {
    const get = vi.spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: [{ id: 'first' }], pagination: { pages: 2 } })
      .mockResolvedValueOnce({ data: [{ id: 'second' }], pagination: { pages: 2 } })
    const result = await boothService.getMyAllocated()
    expect(result.data.map((booth) => booth.id)).toEqual(['first', 'second'])
    expect(get).toHaveBeenNthCalledWith(2, '/booths/mine', { params: { status: 'confirmed', page: 2, limit: 100 } })
  })
  it('surfaces an error if a later booth page fails', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [{ id: 'first' }], pagination: { pages: 2 } }).mockRejectedValueOnce(new Error('Network error'))
    await expect(boothService.getMyAllocated()).rejects.toThrow('Network error')
  })
})
