import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { SessionEditor } from '../pages/dashboard/LivePlanning'
import { eventService, sessionService } from '../services'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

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
