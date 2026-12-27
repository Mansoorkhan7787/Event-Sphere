import mongoose from 'mongoose'
import { Expo } from '../models/Expo.js'
import { EventRegistration } from '../models/Registrations.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { historyCutoff } from '../utils/eventDates.js'

export const eventHistory = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100)
  const cutoff = historyCutoff()
  const attendee = req.auth.role === 'attendee'
  const stages = attendee
    ? [
        {
          $match: {
            attendeeId: new mongoose.Types.ObjectId(req.auth.userId),
            status: { $in: ['confirmed', 'attended'] },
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
            'expo.endDate': { $lt: cutoff },
            'expo.status': { $in: ['published', 'ongoing', 'completed'] },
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
            endDate: { $lt: cutoff },
            status: { $in: ['published', 'ongoing', 'completed', 'cancelled'] },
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
  const [result] = await (attendee ? EventRegistration : Expo).aggregate(stages)
  const total = result?.count?.[0]?.total || 0
  sendSuccess(res, {
    data: result?.data || [],
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  })
})
