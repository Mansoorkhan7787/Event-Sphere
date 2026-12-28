import mongoose from 'mongoose'
import { Expo } from '../models/Expo.js'
import { EventRegistration } from '../models/Registrations.js'
import { ExhibitorApplication } from '../models/ExhibitorApplication.js'
import { ExhibitorProfile } from '../models/ExhibitorProfile.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/apiResponse.js'

export const eventHistory = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const attendee = req.auth.role === 'attendee'
  const exhibitor = req.auth.role === 'exhibitor'
  const profile = exhibitor ? await ExhibitorProfile.findOne({ userId: req.auth.userId }).select('_id') : null
  if (exhibitor && !profile) return sendSuccess(res, { data: [], pagination: { page, limit, total: 0, pages: 0 } })
  const stages = attendee || exhibitor
    ? [
        {
          $match: {
            ...(attendee
              ? { attendeeId: new mongoose.Types.ObjectId(req.auth.userId), status: { $in: ['confirmed', 'attended'] } }
              : { exhibitorId: profile._id, status: 'approved' }),
          },
        },
        {
          $lookup: {
            from: Expo.collection.name,
            localField: 'expoId',
            foreignField: '_id',
            as: 'expo',
          },
        },
        { $unwind: '$expo' },
        {
          $match: {
            'expo.status': 'completed',
          },
        },
        {
          $project: {
            _id: 0,
            id: { $toString: '$expo._id' },
            title: '$expo.title',
            category: '$expo.category',
            city: '$expo.city',
            venue: '$expo.venue',
            startDate: '$expo.startDate',
            endDate: '$expo.endDate',
            registrationNumber: 1,
            participationStatus: '$status',
          },
        },
      ]
    : [
        {
          $match: {
            status: 'completed',
          },
        },
        {
          $project: {
            _id: 0,
            id: { $toString: '$_id' },
            title: 1,
            category: 1,
            city: 1,
            venue: 1,
            startDate: 1,
            endDate: 1,
            status: 1,
            registrationCount: 1,
          },
        },
      ]
  stages.push(
    { $sort: { endDate: -1, id: -1 } },
    {
      $facet: {
        data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        count: [{ $count: 'total' }],
      },
    },
  )
  const [result] = await (attendee ? EventRegistration : exhibitor ? ExhibitorApplication : Expo).aggregate(stages)
  const total = result?.count?.[0]?.total || 0
  sendSuccess(res, {
    data: result?.data || [],
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  })
})
