import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { CompanyProfileSettings } from '../pages/dashboard/CompanyProfileSettings'
import { ExhibitorProfilePage } from '../pages/public/ExhibitorProfilePage'
import { exhibitorService } from '../services'
import { useAppStore } from '../stores/useAppStore'
import { Route, Routes } from 'react-router-dom'

vi.mock('../config/env', () => ({ env: { useMocks: false, apiBaseUrl: 'http://localhost:5000/api/v1' } }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })

it('lets an exhibitor review and save application text as the public company description', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => url === '/profile/me'
    ? { data: { id: 'profile-1', companyName: 'Company', industry: 'Technology', description: '' } }
    : { data: [{ id: 'application-1', companyDetails: { companyName: 'Company' }, productsDescription: 'Digital services for the expo', createdAt: '2030-01-01' }] })
  const save = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: {} })
  render(<QueryClientProvider client={client()}><MemoryRouter><CompanyProfileSettings /></MemoryRouter></QueryClientProvider>)
  const user = userEvent.setup()
  const select = await screen.findByLabelText(/Use text from an expo application/i)
  const description = screen.getByLabelText(/Company description/i)
  expect(description).toHaveValue('')
  await user.selectOptions(select, 'application-1')
  expect(description).toHaveValue('Digital services for the expo')
  expect(save).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Save company profile' }))
  await waitFor(() => expect(save).toHaveBeenCalledWith('/profile/me', expect.objectContaining({ description: 'Digital services for the expo' })))
})

it('shows the public product description, category, and service type', async () => {
  useAppStore.setState({ currentUser: { id: 'owner', role: 'exhibitor' } })
  vi.spyOn(exhibitorService, 'getById').mockResolvedValue({ data: { id: 'profile-1', userId: 'owner', name: 'Company', industry: 'Technology', description: 'Our technology company overview.' } })
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'product-1', name: 'Website design', description: 'Custom websites', category: 'Web development', type: 'service' }] })
  render(<QueryClientProvider client={client()}><MemoryRouter initialEntries={['/exhibitors/profile-1']}><Routes><Route path="/exhibitors/:exhibitorId" element={<ExhibitorProfilePage />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByText('Custom websites')).toBeInTheDocument()
  expect(screen.getByText('Our technology company overview.')).toBeInTheDocument()
  expect(screen.getByText('Web development')).toBeInTheDocument()
  expect(screen.getByText('Service')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Edit company profile/i })).toHaveAttribute('href', '/exhibitor/company-profile')
})
