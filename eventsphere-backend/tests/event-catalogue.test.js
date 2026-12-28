import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { Expo } from '../src/models/Expo.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { Booth } from '../src/models/Booth.js'
import { Product } from '../src/models/Product.js'

const eventId = '507f1f77bcf86cd799439011'
const exhibitorId = '507f1f77bcf86cd799439012'
const boothId = '507f1f77bcf86cd799439013'
const otherId = '507f1f77bcf86cd799439014'
const pageChain = (items) => ({
  sort: vi.fn().mockReturnThis(),
  skip: vi.fn().mockReturnThis(),
  limit: vi.fn().mockResolvedValue(items),
})
afterEach(() => vi.restoreAllMocks())

describe('event catalogue', () => {
  it('scopes companies to approved applications and products to their own allocated event booth', async () => {
    vi.spyOn(Expo, 'exists').mockResolvedValue(true)
    const applications = vi
      .spyOn(ExhibitorApplication, 'find')
      .mockReturnValue({ distinct: vi.fn().mockResolvedValue([exhibitorId]) })
    const profile = {
      _id: exhibitorId,
      toJSON: () => ({
        id: exhibitorId,
        companyName: 'Approved',
        contactEmail: 'private@example.com',
        publicContactEnabled: false,
      }),
    }
    const profiles = vi
      .spyOn(ExhibitorProfile, 'find')
      .mockImplementation((filter) =>
        filter.$or || filter.industry
          ? pageChain([profile])
          : { ...pageChain([profile]), distinct: vi.fn().mockResolvedValue(['Technology']) },
      )
    vi.spyOn(ExhibitorProfile, 'countDocuments').mockResolvedValue(1)
    vi.spyOn(Booth, 'find').mockReturnValue({
      select: vi
        .fn()
        .mockResolvedValue([
          { _id: boothId, allocatedExhibitorId: exhibitorId, boothNumber: 'A1' },
        ]),
    })
    const products = vi.spyOn(Product, 'find').mockReturnValue({
      select: vi.fn().mockResolvedValue([
        { name: 'Allowed', exhibitorId, boothId },
        { name: 'Wrong owner', exhibitorId: otherId, boothId },
      ]),
    })
    const response = await request(createApp()).get(
      `/api/v1/events/${eventId}/exhibitors?industry=Technology`,
    )
    expect(response.status).toBe(200)
    expect(applications).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved', expoId: expect.anything() }),
    )
    expect(String(applications.mock.calls[0][0].expoId)).toBe(eventId)
    expect(profiles.mock.calls[0][0]._id.$in).toEqual([exhibitorId])
    expect(products.mock.calls[0][0]).toEqual(
      expect.objectContaining({ isPublished: true, boothId: { $in: [boothId] } }),
    )
    expect(response.body.data[0].products).toEqual(['Allowed'])
    expect(response.body.data[0].contactEmail).toBeUndefined()
  })
  it('does not expose event products for an unapproved exhibitor', async () => {
    vi.spyOn(Expo, 'exists').mockResolvedValue(true)
    vi.spyOn(ExhibitorApplication, 'exists').mockResolvedValue(false)
    const find = vi.spyOn(Product, 'find')
    const response = await request(createApp()).get(
      `/api/v1/events/${eventId}/exhibitors/${exhibitorId}/products`,
    )
    expect(response.status).toBe(404)
    expect(find).not.toHaveBeenCalled()
  })
  it('restricts event products to published products in allocated booths', async () => {
    vi.spyOn(Expo, 'exists').mockResolvedValue(true)
    vi.spyOn(ExhibitorApplication, 'exists').mockResolvedValue(true)
    const booths = vi
      .spyOn(Booth, 'find')
      .mockReturnValue({ distinct: vi.fn().mockResolvedValue([boothId]) })
    const find = vi.spyOn(Product, 'find').mockReturnValue(pageChain([]))
    vi.spyOn(Product, 'countDocuments').mockResolvedValue(0)
    const response = await request(createApp()).get(
      `/api/v1/events/${eventId}/exhibitors/${exhibitorId}/products`,
    )
    expect(response.status).toBe(200)
    expect(String(booths.mock.calls[0][0].expoId)).toBe(eventId)
    expect(booths.mock.calls[0][0].status).toBe('allocated')
    expect(find.mock.calls[0][0]).toEqual(
      expect.objectContaining({ boothId: { $in: [boothId] }, isPublished: true }),
    )
    expect(String(find.mock.calls[0][0].exhibitorId)).toBe(exhibitorId)
  })
  it('shows only published and ongoing expos in discovery', async () => {
    const find = vi.spyOn(Expo, 'find').mockImplementation(() => ({ ...pageChain([]), distinct: vi.fn().mockResolvedValue([]) }))
    vi.spyOn(Expo, 'countDocuments').mockResolvedValue(0)
    const response = await request(createApp()).get('/api/v1/catalogue/events')
    expect(response.status).toBe(200)
    expect(find.mock.calls[0][0].status).toEqual({ $in: ['published', 'ongoing'] })
    const completed = await request(createApp()).get('/api/v1/catalogue/events?status=completed')
    expect(completed.status).toBe(200)
    expect(find.mock.calls[3][0].status).toEqual({ $in: [] })
  })
  it('filters and paginates public expos without exposing drafts', async () => {
    const find = vi
      .spyOn(Expo, 'find')
      .mockImplementation(() => ({ ...pageChain([]), distinct: vi.fn().mockResolvedValue([]) }))
    vi.spyOn(Expo, 'countDocuments').mockResolvedValue(0)
    const response = await request(createApp()).get(
      '/api/v1/catalogue/events?status=draft&search=a.*&page=2&sort=name',
    )
    expect(response.status).toBe(200)
    expect(find.mock.calls[0][0].status).toEqual({ $in: [] })
    expect(find.mock.calls[0][0].$or[0].title.$regex).toBe('a\\.\\*')
    expect(response.body.pagination.page).toBe(2)
  })
})
