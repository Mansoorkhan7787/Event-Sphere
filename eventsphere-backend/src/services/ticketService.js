import PDFDocument from 'pdfkit'

const dateLabel = (value) => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
}).format(new Date(value))

export function createTicketPdf({ registration, expo, attendee }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: 'EventSphere event ticket' } })
    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
    doc.rect(0, 0, doc.page.width, 125).fill('#0e293c')
    doc.fillColor('#67e8f9').font('Helvetica-Bold').fontSize(15).text('EVENTSPHERE', 48, 40)
    doc.fillColor('#ffffff').fontSize(25).text('Event admission ticket', 48, 68)
    doc.fillColor('#65758a').font('Helvetica-Bold').fontSize(10).text('EXPO', 48, 155)
    doc.fillColor('#10243b').fontSize(23).text(expo.title, 48, 173, { width: 490 })
    doc.moveDown(1.3)
    const field = (label, value) => {
      doc.fillColor('#65758a').font('Helvetica-Bold').fontSize(10).text(label.toUpperCase())
      doc.moveDown(0.35)
      doc.fillColor('#10243b').font('Helvetica').fontSize(13).text(value || 'Not provided', { width: 490 })
      doc.moveDown(1.1)
    }
    field('Attendee', attendee.fullName)
    field('Ticket number', registration.registrationNumber)
    field('Date', `${dateLabel(expo.startDate)} – ${dateLabel(expo.endDate)}`)
    field('Venue', [expo.venue, expo.city].filter(Boolean).join(', '))
    if (expo.openingTime || expo.closingTime)
      field('Event hours', `${expo.openingTime || '—'} – ${expo.closingTime || '—'} (${expo.timeZone || 'Asia/Karachi'})`)
    if (expo.description) field('About this expo', expo.description)
    doc.fillColor('#65758a').fontSize(10).text('Present this ticket with your registration details at the event. Ticket validity depends on your registration status.')
    doc.end()
  })
}
