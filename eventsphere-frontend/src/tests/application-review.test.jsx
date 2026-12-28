import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApplicationDetailPage } from '../pages/dashboard/LiveManagementPages'
import { applicationService, boothService } from '../services'
import { apiClient } from '../api/axiosClient'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

function renderApplication(exhibitorView = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}>
    <MemoryRouter initialEntries={['/applications/app-1']}>
      <Routes><Route path="/applications/:applicationId" element={<ApplicationDetailPage exhibitorView={exhibitorView} />} /></Routes>
    </MemoryRouter>
  </QueryClientProvider>)
}

describe('application decisions', () => {
  it('sends the rejection reason with the decision', async () => {
    vi.spyOn(applicationService, 'getById').mockResolvedValue({ data: { id: 'app-1', expoId: 'expo-1', status: 'pending', companyDetails: { companyName: 'Demo' } } })
    const review = vi.spyOn(applicationService, 'review').mockResolvedValue({ data: {} })
    renderApplication()
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Reason for rejection (optional)'), 'Missing details')
    await user.click(screen.getByRole('button', { name: /reject/i }))
    expect(review).toHaveBeenCalledWith('app-1', 'rejected', 'Missing details')
  })

  it('shows the booth assigned by the organizer without offering booth selection', async () => {
    vi.spyOn(applicationService, 'getById').mockResolvedValue({ data: { id: 'app-1', expoId: 'expo-1', status: 'approved', companyDetails: { companyName: 'Demo' } } })
    vi.spyOn(boothService, 'getMyForExpo').mockResolvedValue({ data: [{ boothNumber: 'A1', status: 'allocated', reservationStatus: 'confirmed', category: 'Standard' }] })
    renderApplication(true)
    expect(await screen.findByText('A1')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Choose a booth' })).not.toBeInTheDocument()
  })

  it('shows company details, products and supporting documents in separate sections', async () => {
    vi.spyOn(applicationService, 'getById').mockResolvedValue({ data: { id: 'app-1', expoId: 'expo-1', status: 'approved', companyDetails: { companyName: 'Demo Company', industry: 'Education', website: 'https://example.test', contactEmail: 'demo@example.test', logoUrl: '/api/v1/uploads/507f1f77bcf86cd799439012' }, productsDescription: 'Learning tools', documents: ['document-1'] } })
    vi.spyOn(boothService, 'getMyForExpo').mockResolvedValue({ data: [] })
    renderApplication(true)
    expect(await screen.findByRole('heading', { name: 'Company information' })).toBeInTheDocument()
    expect(screen.getByText('demo@example.test')).toBeInTheDocument()
    expect(screen.getByText('Learning tools')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Demo Company logo' })).toHaveAttribute('src', expect.stringContaining('/api/v1/uploads/507f1f77bcf86cd799439012'))
    expect(screen.getByRole('link', { name: 'Open document 1' })).toHaveAttribute('href', expect.stringContaining('/uploads/document-1'))
  })

  it('lets an admin assign an available booth to an approved application', async () => {
    vi.spyOn(applicationService, 'getById').mockResolvedValue({ data: { id: 'app-1', expoId: 'expo-1', exhibitorId: 'ex-1', status: 'approved', companyDetails: { companyName: 'Demo' } } })
    vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [{ id: 'booth-1', boothNumber: 'A1', category: 'Standard', status: 'available' }] })
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: {} })
    renderApplication()
    const user = userEvent.setup()
    await user.selectOptions(await screen.findByLabelText('Available booth'), 'booth-1')
    await user.click(screen.getByRole('button', { name: 'Allocate booth' }))
    expect(post).toHaveBeenCalledWith('/applications/app-1/allocate-booth', { boothId: 'booth-1' })
  })
})
