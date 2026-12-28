import express from 'express'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadTicket } from '../src/controllers/ticketController.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { EventRegistration } from '../src/models/Registrations.js'
import { Expo } from '../src/models/Expo.js'

const registration = { expoId: 'expo-1', attendeeId: 'attendee-1', registrationNumber: 'ES-TEST123', status: 'confirmed' }
const expo = { title: 'Technology Expo', startDate: '2030-05-10', endDate: '2030-05-11', venue: 'Expo Centre', city: 'Karachi', description: 'A technology event.' }
const app = express()
app.use((req, _res, next) => { req.auth = { userId: 'attendee-1' }; req.user = { fullName: 'Test Attendee' }; next() })
app.get('/ticket/:id', downloadTicket)
app.use(errorHandler)
afterEach(() => vi.restoreAllMocks())

describe('attendee ticket download', () => {
  it('generates a PDF for the owner of a confirmed registration', async () => {
    const find = vi.spyOn(EventRegistration, 'findOne').mockResolvedValue(registration)
    vi.spyOn(Expo, 'findById').mockResolvedValue(expo)
    const response = await request(app).get('/ticket/registration-1')
    expect(find).toHaveBeenCalledWith({ _id: 'registration-1', attendeeId: 'attendee-1' })
    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('application/pdf')
    expect(response.headers['content-disposition']).toContain('ES-TEST123.pdf')
    expect(response.body.subarray(0, 5).toString()).toBe('%PDF-')
  })
  it('does not reveal a registration owned by someone else', async () => {
    vi.spyOn(EventRegistration, 'findOne').mockResolvedValue(null)
    expect((await request(app).get('/ticket/other')).status).toBe(404)
  })
  it('does not issue a ticket for a cancelled registration', async () => {
    vi.spyOn(EventRegistration, 'findOne').mockResolvedValue({ ...registration, status: 'cancelled' })
    expect((await request(app).get('/ticket/registration-1')).status).toBe(409)
  })
  it('does not issue a ticket for a cancelled expo', async () => {
    vi.spyOn(EventRegistration, 'findOne').mockResolvedValue(registration)
    vi.spyOn(Expo, 'findById').mockResolvedValue({ ...expo, status: 'cancelled' })
    expect((await request(app).get('/ticket/registration-1')).status).toBe(409)
  })
})
