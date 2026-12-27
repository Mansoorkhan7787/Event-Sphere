import mongoose from 'mongoose'
import { Expo } from '../models/Expo.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { Booth } from '../models/Booth.js'
import { Product } from '../models/Product.js'
import { badRequest, notFound } from '../errors/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { escapedSearch as safeTerm } from '../utils/resourceSearch.js'

const profileForPublic = (profile) => {
  const value = profile.toJSON()
  delete value.address
  delete value.contactPhone
  if (!value.publicContactEnabled) {
    delete value.contactEmail
    delete value.userId
  }
  return value
}

async function eventIdFor(req) {
  if (!mongoose.isValidObjectId(req.params.eventId)) throw badRequest('Invalid event identifier')
  const id = new mongoose.Types.ObjectId(req.params.eventId)
  const filter = {
    _id: id,
    ...(req.auth?.role === 'admin'
      ? {}
      : { status: { $in: ['published', 'ongoing', 'completed'] } }),
  }
  if (!(await Expo.exists(filter))) throw notFound('Event')
  return id
}

export const eventExhibitors = asyncHandler(async (req, res) => {
  const expoId = await eventIdFor(req)
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const ids = await ExhibitorApplication.find({ expoId, status: 'approved' }).distinct(
    'exhibitorId',
  )
  const filter = { _id: { $in: ids } }
  if (typeof req.query.industry === 'string' && req.query.industry.trim())
    filter.industry = req.query.industry.trim()
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const term = safeTerm(req.query.search)
    const matching = new RegExp(term, 'i')
    const booths = await Booth.find({
      expoId,
      status: 'allocated',
      allocatedExhibitorId: { $in: ids },
    }).select('_id allocatedExhibitorId boothNumber')
    const boothOwners = new Map(
      booths.map((booth) => [String(booth._id), String(booth.allocatedExhibitorId)]),
    )
    const matchingIds = new Set(
      booths
        .filter((booth) => matching.test(booth.boothNumber))
        .map((booth) => String(booth.allocatedExhibitorId)),
    )
    if (booths.length) {
      const products = await Product.find({
        exhibitorId: { $in: ids },
        boothId: { $in: booths.map((booth) => booth._id) },
        isPublished: true,
        name: { $regex: term, $options: 'i' },
      }).select('exhibitorId boothId')
      for (const product of products)
        if (boothOwners.get(String(product.boothId)) === String(product.exhibitorId))
          matchingIds.add(String(product.exhibitorId))
    }
    filter.$or = [
      { companyName: { $regex: term, $options: 'i' } },
      { industry: { $regex: term, $options: 'i' } },
      { _id: { $in: [...matchingIds] } },
    ]
  }
  const [profiles, total, industries] = await Promise.all([
    ExhibitorProfile.find(filter)
      .sort({ companyName: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ExhibitorProfile.countDocuments(filter),
    ExhibitorProfile.find({ _id: { $in: ids } }).distinct('industry'),
  ])
  const booths = profiles.length
    ? await Booth.find({
        expoId,
        status: 'allocated',
        allocatedExhibitorId: { $in: profiles.map((item) => item._id) },
      }).select('_id allocatedExhibitorId boothNumber')
    : []
  const products = booths.length
    ? await Product.find({
        exhibitorId: { $in: profiles.map((item) => item._id) },
        boothId: { $in: booths.map((item) => item._id) },
        isPublished: true,
      }).select('name exhibitorId boothId')
    : []
  const data = profiles.map((profile) => {
    const value = profileForPublic(profile)
    const ownedBooths = booths.filter(
      (booth) => String(booth.allocatedExhibitorId) === String(profile._id),
    )
    const ownedBoothIds = new Set(ownedBooths.map((booth) => String(booth._id)))
    value.boothNumber = ownedBooths.map((booth) => booth.boothNumber).join(', ') || null
    value.products = products
      .filter(
        (product) =>
          String(product.exhibitorId) === String(profile._id) &&
          ownedBoothIds.has(String(product.boothId)),
      )
      .map((product) => product.name)
    return value
  })
  sendSuccess(res, {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      industries: industries.filter(Boolean).sort(),
    },
  })
})

export const globalExhibitors = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const filter = {}
  if (typeof req.query.industry === 'string' && req.query.industry.trim())
    filter.industry = req.query.industry.trim()
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const term = safeTerm(req.query.search)
    const [productIds, boothIds] = await Promise.all([
      Product.find({ isPublished: true, name: { $regex: term, $options: 'i' } }).distinct(
        'exhibitorId',
      ),
      Booth.find({ status: 'allocated', boothNumber: { $regex: term, $options: 'i' } }).distinct(
        'allocatedExhibitorId',
      ),
    ])
    filter.$or = [
      { companyName: { $regex: term, $options: 'i' } },
      { industry: { $regex: term, $options: 'i' } },
      { _id: { $in: [...productIds, ...boothIds].filter(Boolean) } },
    ]
  }
  const [profiles, total, industries] = await Promise.all([
    ExhibitorProfile.find(filter)
      .sort({ companyName: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ExhibitorProfile.countDocuments(filter),
    ExhibitorProfile.find({}).distinct('industry'),
  ])
  const products = profiles.length
    ? await Product.find({
        exhibitorId: { $in: profiles.map((item) => item._id) },
        isPublished: true,
      }).select('name exhibitorId')
    : []
  const data = profiles.map((profile) => ({
    ...profileForPublic(profile),
    products: products
      .filter((item) => String(item.exhibitorId) === String(profile._id))
      .map((item) => item.name),
  }))
  sendSuccess(res, {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      industries: industries.filter(Boolean).sort(),
    },
  })
})

export const eventExhibitorProducts = asyncHandler(async (req, res) => {
  const expoId = await eventIdFor(req)
  if (!mongoose.isValidObjectId(req.params.exhibitorId))
    throw badRequest('Invalid exhibitor identifier')
  const exhibitorId = new mongoose.Types.ObjectId(req.params.exhibitorId)
  if (!(await ExhibitorApplication.exists({ expoId, exhibitorId, status: 'approved' })))
    throw notFound('Approved exhibitor')
  const booths = await Booth.find({
    expoId,
    allocatedExhibitorId: exhibitorId,
    status: 'allocated',
  }).distinct('_id')
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const filter = { exhibitorId, boothId: { $in: booths }, isPublished: true }
  const [data, total] = await Promise.all([
    Product.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ])
  sendSuccess(res, { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

export const globalEvents = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100)
  const statuses = ['published', 'ongoing', 'completed']
  const filter = { status: { $in: statuses } }
  if (typeof req.query.status === 'string' && req.query.status)
    filter.status = { $in: statuses.includes(req.query.status) ? [req.query.status] : [] }
  for (const key of ['category', 'city'])
    if (typeof req.query[key] === 'string' && req.query[key].trim())
      filter[key] = req.query[key].trim()
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const term = safeTerm(req.query.search)
    filter.$or = ['title', 'category', 'city'].map((key) => ({
      [key]: { $regex: term, $options: 'i' },
    }))
  }
  const sort = req.query.sort === 'name' ? { title: 1, _id: 1 } : { startDate: 1, _id: 1 }
  const publicFilter = { status: { $in: statuses } }
  const [data, total, categories, cities] = await Promise.all([
    Expo.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Expo.countDocuments(filter),
    Expo.find(publicFilter).distinct('category'),
    Expo.find(publicFilter).distinct('city'),
  ])
  sendSuccess(res, {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      categories: categories.filter(Boolean).sort(),
      cities: cities.filter(Boolean).sort(),
    },
  })
})
