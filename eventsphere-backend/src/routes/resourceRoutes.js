import { Router } from 'express'
import { crudController } from '../controllers/crudFactory.js'
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { Booth } from '../models/Booth.js'
import { forbidden } from '../errors/AppError.js'

export function resourceRoutes(Model, options) {
  const router = Router()
  const controller = crudController(Model, options)
  const readAuth = options.publicRead ? optionalAuthenticate : authenticate
  const scopeRead = async (req, _res, next) => {
    try {
      if (Model.modelName === 'Expo' && req.auth?.role !== 'admin')
        req.resourceFilter = { status: { $in: ['published', 'ongoing', 'completed'] } }
      if (Model.modelName === 'Product' && req.auth?.role !== 'admin') {
        const profile =
          req.auth?.role === 'exhibitor'
            ? await ExhibitorProfile.findOne({ userId: req.auth.userId }).select('_id')
            : null
        const requested = req.query.exhibitorId
        req.resourceFilter =
          req.auth?.role === 'exhibitor' && !requested
            ? { exhibitorId: profile?._id || { $in: [] } }
            : profile && String(profile._id) === String(requested)
              ? { exhibitorId: profile._id }
              : { isPublished: true }
        return next()
      }
      if (!req.auth || req.auth.role === 'admin') return next()
      if (options.ownerField) req.resourceFilter = { [options.ownerField]: req.auth.userId }
      if (options.exhibitorOwned) {
        const profile = await ExhibitorProfile.findOne({ userId: req.auth.userId }).select('_id')
        if (profile) req.resourceFilter = { exhibitorId: profile._id }
        else if (!options.publicRead) req.resourceFilter = { exhibitorId: { $in: [] } }
      }
      next()
    } catch (error) {
      next(error)
    }
  }
  const scopeExhibitor = async (req, _res, next) => {
    if (!options.exhibitorOwned || req.auth.role !== 'exhibitor') return next()
    req.body ||= {}
    try {
      const profile = await ExhibitorProfile.findOne({ userId: req.auth.userId }).select('_id')
      if (!profile) throw forbidden('An exhibitor profile is required')
      if (req.params.id) {
        const owned = await Model.exists({ _id: req.params.id, exhibitorId: profile._id })
        if (!owned) throw forbidden('You can only manage your company resources')
      }
      if (['Product', 'Staff'].includes(Model.modelName) && req.body.boothId) {
        const booth = await Booth.exists({
          _id: req.body.boothId,
          allocatedExhibitorId: profile._id,
          status: 'allocated',
        })
        if (!booth) throw forbidden('Select a booth allocated to your company')
      }
      req.body.exhibitorId = profile._id
      next()
    } catch (error) {
      next(error)
    }
  }
  const scopeOwner = async (req, _res, next) => {
    if (!options.ownerField || req.auth.role === 'admin') return next()
    req.body ||= {}
    try {
      if (req.params.id) {
        const owned = await Model.exists({
          _id: req.params.id,
          [options.ownerField]: req.auth.userId,
        })
        if (!owned) throw forbidden('You can only manage your own records')
      }
      req.body[options.ownerField] = req.auth.userId
      if (Model.modelName === 'Feedback') {
        delete req.body.status
        delete req.body.adminResponse
        delete req.body.resolvedBy
      }
      next()
    } catch (error) {
      next(error)
    }
  }
  router.get('/', readAuth, scopeRead, controller.list)
  router.get('/:id', readAuth, scopeRead, controller.get)
  // Applications and reservations must go through their workflow endpoints so
  // decisions and booth status cannot be changed independently.
  if (options.readOnly) return router
  router.post(
    '/',
    authenticate,
    authorize(...(options.writeRoles || ['admin'])),
    scopeOwner,
    scopeExhibitor,
    controller.create,
  )
  router.patch(
    '/:id',
    authenticate,
    authorize(...(options.changeRoles || options.writeRoles || ['admin'])),
    scopeOwner,
    scopeExhibitor,
    controller.update,
  )
  router.delete(
    '/:id',
    authenticate,
    authorize(...(options.changeRoles || options.writeRoles || ['admin'])),
    scopeOwner,
    scopeExhibitor,
    controller.remove,
  )
  return router
}
