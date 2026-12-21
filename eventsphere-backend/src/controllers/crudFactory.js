import { notFound } from '../errors/AppError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const publicProfile = (item, req, Model) => {
  if (Model.modelName !== 'ExhibitorProfile' || req.auth?.role === 'admin' || String(item.userId) === req.auth?.userId) return item
  const value = item.toJSON()
  delete value.address
  delete value.contactPhone
  if (!value.publicContactEnabled) { delete value.contactEmail; delete value.userId }
  return value
}

const safeFilter = (query, allowed = []) => Object.fromEntries(allowed.filter((key) => query[key] !== undefined).map((key) => [key, query[key]]))

export const crudController = (Model, { name, filters = [], defaultFilter = {}, sort = '-createdAt' }) => ({
  list: asyncHandler(async (req, res) => {
    const page = Math.max(Number(req.query.page) || 1, 1)
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const filter = { ...defaultFilter, ...req.resourceFilter, ...safeFilter(req.query, filters) }
    if (req.query.search) filter.$text = { $search: String(req.query.search) }
    const [data, total] = await Promise.all([Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit), Model.countDocuments(filter)])
    sendSuccess(res, { data: data.map((item) => publicProfile(item, req, Model)), pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
  }),
  get: asyncHandler(async (req, res) => {
    const data = await Model.findOne({ _id: req.params.id, ...req.resourceFilter })
    if (!data) throw notFound(name)
    sendSuccess(res, { data: publicProfile(data, req, Model) })
  }),
  create: asyncHandler(async (req, res) => { const data = await Model.create(req.body); req.app.get('io')?.emit('resource:changed', { resource: Model.modelName, id: data.id, action: 'created', expoId: data.expoId }); sendSuccess(res, { statusCode: 201, message: `${name} created`, data }) }),
  update: asyncHandler(async (req, res) => {
    const data = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!data) throw notFound(name)
    req.app.get('io')?.emit('resource:changed', { resource: Model.modelName, id: data.id, action: 'updated', expoId: data.expoId })
    sendSuccess(res, { message: `${name} updated`, data })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await Model.findByIdAndDelete(req.params.id)
    if (!data) throw notFound(name)
    req.app.get('io')?.emit('resource:changed', { resource: Model.modelName, id: data.id, action: 'deleted', expoId: data.expoId })
    sendSuccess(res, { message: `${name} deleted` })
  }),
})
