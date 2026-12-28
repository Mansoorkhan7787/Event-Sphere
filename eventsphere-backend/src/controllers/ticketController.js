import { EventRegistration } from '../models/Registrations.js'
import { Expo } from '../models/Expo.js'
import { conflict, notFound } from '../errors/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { createTicketPdf } from '../services/ticketService.js'

export const downloadTicket = asyncHandler(async (req, res) => {
  const registration = await EventRegistration.findOne({ _id: req.params.id, attendeeId: req.auth.userId })
  if (!registration) throw notFound('Registration')
  if (!['confirmed', 'attended'].includes(registration.status))
    throw conflict('This registration is cancelled; its ticket is not available.', 'TICKET_UNAVAILABLE')
  const expo = await Expo.findById(registration.expoId)
  if (!expo) throw notFound('Expo')
  if (expo.status === 'cancelled')
    throw conflict('This expo has been cancelled; its ticket is not available.', 'TICKET_UNAVAILABLE')
  const pdf = await createTicketPdf({ registration, expo, attendee: req.user })
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="eventsphere-${registration.registrationNumber.replace(/[^a-zA-Z0-9-]/g, '')}.pdf"`,
    'Cache-Control': 'private, no-store',
  })
  res.send(pdf)
})
