import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { ExhibitorApplicationForm } from '../pages/dashboard/LiveManagementPages'
import { apiClient } from '../api/axiosClient'
import { applicationService } from '../services'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('uploads the company logo and includes it in the application', async () => {
  const originalUrl = globalThis.URL
  class TestUrl extends originalUrl {}
  TestUrl.createObjectURL = vi.fn(() => 'blob:logo')
  TestUrl.revokeObjectURL = vi.fn()
  vi.stubGlobal('URL', TestUrl)
  vi.spyOn(apiClient, 'get').mockImplementation(async (url) => url === '/applications' ? { data: [] } : { data: { companyName: 'Demo' } })
  const upload = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { url: '/api/v1/uploads/507f1f77bcf86cd799439012' } })
  const create = vi.spyOn(applicationService, 'create').mockResolvedValue({ data: {} })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/events/expo-1']}><Routes><Route path="/events/:eventId" element={<ExhibitorApplicationForm />} /></Routes></MemoryRouter></QueryClientProvider>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Company name'), 'Demo')
  await user.type(screen.getByLabelText('Industry'), 'Education')
  await user.type(screen.getByLabelText('Contact email'), 'demo@example.test')
  await user.type(screen.getByLabelText('Products and participation'), 'Learning tools')
  await user.upload(screen.getByLabelText(/company logo or image/i), new File(['png'], 'logo.png', { type: 'image/png' }))
  expect(await screen.findByRole('img', { name: 'Company logo preview' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Submit application' }))
  await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ companyDetails: expect.objectContaining({ logoUrl: '/api/v1/uploads/507f1f77bcf86cd799439012' }) })))
  expect(upload.mock.calls[0][1].get('category')).toBe('companyLogo')
})
