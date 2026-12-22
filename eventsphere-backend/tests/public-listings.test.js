import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { Expo } from '../src/models/Expo.js'
import { Product } from '../src/models/Product.js'

afterEach(() => vi.restoreAllMocks())
const mockFind = (Model) => {
  const chain = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([]) }
  const find = vi.spyOn(Model, 'find').mockReturnValue(chain)
  vi.spyOn(Model, 'countDocuments').mockResolvedValue(0)
  return find
}

describe('public listings', () => {
  it('never exposes draft expos to guests, even when a draft filter is requested', async () => {
    const find = mockFind(Expo)
    const response = await request(createApp()).get('/api/v1/events?status=draft')
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ status: { $in: ['published', 'ongoing', 'completed'] } }))
  })
  it('only exposes published products to guests', async () => {
    const find = mockFind(Product)
    const response = await request(createApp()).get('/api/v1/products?isPublished=false')
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ isPublished: true }))
  })
})
