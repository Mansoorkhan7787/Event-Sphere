import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApplicationDetailPage } from '../pages/dashboard/LiveManagementPages'
import { applicationService } from '../services'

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

  it('offers booth selection only after approval', async () => {
    vi.spyOn(applicationService, 'getById').mockResolvedValue({ data: { id: 'app-1', expoId: 'expo-1', status: 'approved', companyDetails: { companyName: 'Demo' } } })
    renderApplication(true)
    expect(await screen.findByRole('link', { name: 'Choose a booth' })).toHaveAttribute('href', '/exhibitor/events/expo-1/booths')
  })
})
