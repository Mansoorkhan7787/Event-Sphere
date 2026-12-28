import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { ExhibitorApplicationForm, EventRegistrationPage } from '../pages/dashboard/LiveManagementPages'
import { eventService } from '../services'
afterEach(() => { cleanup(); vi.restoreAllMocks() })
function renderPage(component) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/expo-1']}><Routes><Route path="/events/:eventId" element={component} /></Routes></MemoryRouter></QueryClientProvider>)
}
it('hides the exhibitor form for a previous application', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'application-1', status: 'rejected' }] })
  renderPage(<ExhibitorApplicationForm />)
  expect(await screen.findByText('Application already submitted')).toBeInTheDocument()
  expect(screen.queryByLabelText('Company name')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'View application' })).toHaveAttribute('href', '/exhibitor/applications/application-1')
})
it('hides attendee registration for an existing ticket record', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'ticket-1', status: 'confirmed' }] })
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { title: 'Expo' } })
  renderPage(<EventRegistrationPage />)
  expect(await screen.findByText('Already registered')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Confirm registration' })).not.toBeInTheDocument()
})
it('does not show the application form if the duplicate check fails', async () => {
  vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('Network error'))
  renderPage(<ExhibitorApplicationForm />)
  expect(await screen.findByText('Unable to check your application')).toBeInTheDocument()
  expect(screen.queryByLabelText('Company name')).not.toBeInTheDocument()
})
