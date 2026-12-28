import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { ExpoManagementDetailPage } from '../pages/dashboard/LiveManagementPages'
import { ResourcePage } from '../pages/dashboard/LiveResourcePage'
import { eventService } from '../services'
import { resourceService } from '../services/resourceService'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

it('links an expo overview to its own applications', async () => {
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { id: 'expo-1', title: 'Test Expo', city: 'Lahore', venue: 'Hall' } })
  render(<QueryClientProvider client={client()}><MemoryRouter initialEntries={['/admin/events/expo-1']}><Routes><Route path="/admin/events/:eventId" element={<ExpoManagementDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByRole('link', { name: /Applications/ })).toHaveAttribute('href', '/admin/applications?expoId=expo-1')
})

it('keeps the selected expo filter while searching and filtering by status', async () => {
  vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { id: 'expo-1', title: 'Test Expo' } })
  const list = vi.spyOn(resourceService, 'list').mockResolvedValue({ data: [], pagination: { pages: 0 } })
  render(<QueryClientProvider client={client()}><MemoryRouter initialEntries={['/admin/applications?expoId=expo-1']}><ResourcePage type="applications" /></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText('Applications for Test Expo.')).toBeInTheDocument()
  const user = userEvent.setup()
  await user.type(screen.getByPlaceholderText('Search applications'), 'company')
  await user.selectOptions(screen.getByLabelText('Filter by status'), 'approved')
  await waitFor(() => expect(list).toHaveBeenCalledWith('applications', expect.objectContaining({ expoId: 'expo-1', search: 'company', status: 'approved', page: 1 })))
  expect(screen.getByRole('link', { name: /Back to expo/ })).toHaveAttribute('href', '/admin/events/expo-1')
})
