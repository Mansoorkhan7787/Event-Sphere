import { afterEach, describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { submitApplication, registerForExpo } from '../src/controllers/workflowController.js'
import { ExhibitorProfile } from '../src/models/ExhibitorProfile.js'
import { ExhibitorApplication } from '../src/models/ExhibitorApplication.js'
import { EventRegistration } from '../src/models/Registrations.js'
import { Expo } from '../src/models/Expo.js'
import { UploadedFile } from '../src/models/Technical.js'
import { Notification } from '../src/models/Notification.js'
import { User } from '../src/models/User.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
vi.mock('../src/services/boothReservationLock.js', () => ({ withBoothReservationLock: (_expo, _user, action) => action() }))
const app = express()
app.use(express.json())
app.use((req, _res, next) => { req.auth = { userId: '507f1f77bcf86cd799439011' }; next() })
app.post('/application', submitApplication)
app.post('/register/:expoId', registerForExpo)
app.use(errorHandler)
afterEach(() => vi.restoreAllMocks())
describe('one registration per expo', () => {
  it('creates an application from the saved company profile rather than submitted overrides', async () => {
    const profile = { _id: '507f1f77bcf86cd799439012', companyName: 'Saved company', industry: 'Technology', description: '', website: 'https://example.com', contactEmail: 'owner@example.com', companyLogoUrl: '/api/v1/uploads/507f1f77bcf86cd799439015' }
    vi.spyOn(ExhibitorProfile, 'findOne').mockResolvedValue(profile)
    vi.spyOn(ExhibitorApplication, 'exists').mockResolvedValue(null)
    vi.spyOn(Expo, 'findOne').mockResolvedValue({ title: 'Expo' })
    vi.spyOn(UploadedFile, 'countDocuments').mockResolvedValue(0)
    vi.spyOn(Notification, 'insertMany').mockResolvedValue([])
    vi.spyOn(User, 'find').mockReturnValue({ select: () => ({ lean: async () => [] }) })
    const create = vi.spyOn(ExhibitorApplication, 'create').mockImplementation(async (value) => ({ ...value, _id: '507f1f77bcf86cd799439014' }))
    const response = await request(app).post('/application').send({ expoId: '507f1f77bcf86cd799439013', useCompanyProfile: true, companyDetails: { companyName: 'Forged' }, productsDescription: 'Forged' })
    expect(response.status).toBe(201)
    expect(create.mock.calls[0][0]).toMatchObject({ exhibitorId: profile._id, companyDetails: { companyName: 'Saved company', industry: 'Technology', logoUrl: profile.companyLogoUrl, source: 'companyProfile' }, productsDescription: '', documents: [] })
  })
  it('requires a complete company profile for profile-based applications', async () => {
    vi.spyOn(ExhibitorProfile, 'findOne').mockResolvedValue({ companyName: 'Company', industry: '' })
    const response = await request(app).post('/application').send({ expoId: '507f1f77bcf86cd799439013', useCompanyProfile: true })
    expect(response.status).toBe(400)
    expect(response.body.code).toBe('PROFILE_INCOMPLETE')
  })
  it('blocks a second exhibitor application for any existing status', async () => {
    vi.spyOn(ExhibitorProfile, 'findOne').mockResolvedValue({ _id: '507f1f77bcf86cd799439012' })
    const exists = vi.spyOn(ExhibitorApplication, 'exists').mockResolvedValue({ _id: 'old' })
    const create = vi.spyOn(ExhibitorApplication, 'create')
    const response = await request(app).post('/application').send({ expoId: '507f1f77bcf86cd799439013', companyDetails: { companyName: 'Company' }, productsDescription: 'Products' })
    expect(response.status).toBe(409)
    expect(response.body.code).toBe('APPLICATION_ALREADY_EXISTS')
    expect(exists.mock.calls[0][0]).toEqual({ expoId: '507f1f77bcf86cd799439013', exhibitorId: '507f1f77bcf86cd799439012' })
    expect(create).not.toHaveBeenCalled()
  })
  it('blocks a second attendee registration before changing capacity', async () => {
    const exists = vi.spyOn(EventRegistration, 'exists').mockResolvedValue({ _id: 'old' })
    const update = vi.spyOn(Expo, 'findOneAndUpdate')
    const response = await request(app).post('/register/507f1f77bcf86cd799439013')
    expect(response.status).toBe(409)
    expect(response.body.code).toBe('REGISTRATION_ALREADY_EXISTS')
    expect(exists.mock.calls[0][0]).toEqual({ expoId: '507f1f77bcf86cd799439013', attendeeId: '507f1f77bcf86cd799439011' })
    expect(update).not.toHaveBeenCalled()
  })
})
