import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { ResourcePage } from '../pages/dashboard/LiveResourcePage'
import { resourceService } from '../services/resourceService'
import { apiClient } from '../api/axiosClient'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('lets the attendee download the PDF for a confirmed registration', async () => {
  vi.spyOn(resourceService, 'list').mockResolvedValue({ data: [
    { id: 'registration-1', expoId: 'expo-1', expoTitle: 'Technology Expo', registrationNumber: 'ES-123', status: 'confirmed' },
    { id: 'registration-2', expoId: 'expo-2', expoTitle: 'Past Expo', registrationNumber: 'ES-456', status: 'cancelled' },
  ] })
  const get = vi.spyOn(apiClient, 'get').mockResolvedValue(new Blob(['pdf'], { type: 'application/pdf' }))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:ticket'), revokeObjectURL: vi.fn() }))
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><ResourcePage type="registrations" role="attendee" /></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText('Technology Expo')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /download ticket/i })).toHaveLength(1)
  expect(screen.getByText('Ticket ES-123')).toBeInTheDocument()
  expect(screen.queryByText('registration-1')).not.toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: 'View expo' })[0]).toHaveAttribute('href', '/events/expo-1')
  await userEvent.click(screen.getByRole('button', { name: /download ticket/i }))
  expect(get).toHaveBeenCalledWith('/registrations/events/registration-1/ticket', { responseType: 'blob' })
  expect(click).toHaveBeenCalled()
})
