import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { ExhibitorApplicationForm } from '../pages/dashboard/LiveManagementPages'
import { applicationService, eventService } from '../services'
import { useAppStore } from '../stores/useAppStore'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('shows the saved company profile and submits it without asking for another form', async () => {
  useAppStore.setState({ currentUser: { id: 'user-1', role: 'exhibitor' } })
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => url === '/profile/me'
    ? { data: { companyName: 'Saved Company', industry: 'Technology', description: 'Digital services' } }
    : { data: [] })
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { id: 'expo-1', title: 'Technology Expo' } })
  const submit = vi.spyOn(applicationService, 'create').mockResolvedValue({ data: { id: 'application-1' } })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/exhibitor/events/expo-1/apply']}><Routes><Route path="/exhibitor/events/:eventId/apply" element={<ExhibitorApplicationForm />} /><Route path="/exhibitor/applications" element={<p>Applications</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText('Saved Company')).toBeInTheDocument()
  expect(screen.getByText('Digital services')).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  await userEvent.setup().click(screen.getByRole('button', { name: 'Submit application' }))
  await waitFor(() => expect(submit).toHaveBeenCalledWith({ expoId: 'expo-1', useCompanyProfile: true }))
})
