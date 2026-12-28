import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { SessionEditor } from '../pages/dashboard/LivePlanning'
import { eventService, sessionService } from '../services'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it.each(['attendee', 'exhibitor'])('shows the full session card to an %s', async (role) => {
  vi.spyOn(sessionService, 'getByEvent').mockResolvedValue({ data: [{ id: 's1', title: 'Design workshop', description: 'Practical design', sessionType: 'workshop', status: 'scheduled', startTime: '2099-12-29T09:00:00Z', endTime: '2099-12-29T10:00:00Z', location: 'Hall A', capacity: 100, registrationCount: 5, speakers: [{ fullName: 'Ayesha Khan' }] }] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/1']}><Routes><Route path="/events/:eventId" element={<SessionEditor exhibitor={role === 'exhibitor'} />} /></Routes></MemoryRouter></QueryClientProvider>)
  const heading = await screen.findByRole('heading', { name: 'Design workshop' }, { timeout: 15000 })
  expect(heading.closest('article')).toHaveClass('session-card')
  expect(heading.closest('article').parentElement).toHaveClass('dashboard-session-list')
  expect(screen.getByText('Ayesha Khan')).toBeInTheDocument()
  expect(screen.getByText('Hall A')).toBeInTheDocument()
  if (role === 'attendee') expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/attendee/sessions/s1')
  else expect(screen.queryByRole('link', { name: 'View' })).not.toBeInTheDocument()
})

it('shows session information and speaker names in the admin schedule', async () => {
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { startDate: '2099-12-29', endDate: '2099-12-31' } })
  vi.spyOn(sessionService, 'getByEvent').mockResolvedValue({ data: [{
    id: 's1', title: 'Design workshop', description: 'Practical design', topic: 'Design',
    sessionType: 'workshop', status: 'scheduled', startTime: '2099-12-29T09:00:00Z',
    endTime: '2099-12-29T10:00:00Z', location: 'Hall A', capacity: 100,
    registrationCount: 5, speakers: [{ fullName: 'Ayesha Khan' }, { fullName: 'Ali Khan' }],
  }] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/1']}><Routes><Route path="/events/:eventId" element={<SessionEditor admin />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByRole('heading', { name: 'Design workshop' })).toBeInTheDocument()
  expect(screen.getByText('Ayesha Khan, Ali Khan')).toBeInTheDocument()
  expect(screen.getByText('Hall A')).toBeInTheDocument()
  expect(screen.getByText('5 / 100 registered')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
})

it('prevents adding sessions to a completed expo', async () => {
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { status: 'completed', startDate: '2026-12-24', endDate: '2026-12-25' } })
  vi.spyOn(sessionService, 'getByEvent').mockResolvedValue({ data: [] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/1']}><Routes><Route path="/events/:eventId" element={<SessionEditor admin />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText(/new sessions cannot be added/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add session' })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Add session' }))
  expect(screen.queryByRole('heading', { name: 'New session' })).not.toBeInTheDocument()
})

it('does not show the date error until an invalid date is entered', async () => {
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { status: 'published', startDate: '2099-12-29', endDate: '2099-12-31' } })
  vi.spyOn(sessionService, 'getByEvent').mockResolvedValue({ data: [] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/1']}><Routes><Route path="/events/:eventId" element={<SessionEditor admin />} /></Routes></MemoryRouter></QueryClientProvider>)
  const button = await screen.findByRole('button', { name: 'Add session' })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
  expect(screen.getByRole('heading', { name: 'New session' })).toBeInTheDocument()
  expect(screen.queryByText(/session dates must be between/i)).not.toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: '2099-12-28T12:00' } })
  fireEvent.change(screen.getByLabelText('End'), { target: { value: '2099-12-28T13:00' } })
  fireEvent.submit(screen.getByRole('button', { name: 'Save session' }).closest('form'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Session start and end must be within the expo dates.')
})
