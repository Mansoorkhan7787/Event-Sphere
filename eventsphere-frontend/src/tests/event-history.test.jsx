import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { EventHistoryPage } from '../pages/dashboard/EventHistoryPage'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('shows ended registrations with event details', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    data: [
      {
        id: 'expo-1',
        title: 'Past Technology Expo',
        category: 'Technology',
        startDate: '2026-01-01T00:00:00Z',
        endDate: '2026-01-02T00:00:00Z',
        venue: 'Expo Centre',
        city: 'Karachi',
        registrationNumber: 'ES-123',
      },
    ],
    pagination: { total: 1, pages: 1 },
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <EventHistoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('heading', { name: 'Past Technology Expo' })).toBeInTheDocument()
  expect(screen.getByText(/ES-123/)).toBeInTheDocument()
  expect(screen.getByText(/Expo Centre, Karachi/)).toBeInTheDocument()
})

it('shows a helpful empty state when there are no past events', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [], pagination: { total: 0, pages: 0 } })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <EventHistoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText('No past events yet')).toBeInTheDocument()
})
