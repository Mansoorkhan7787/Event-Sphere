import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { SessionDetailPage } from '../pages/dashboard/LiveManagementPages'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

function renderSession(registrations) {
  vi.spyOn(apiClient, 'get').mockImplementation((url) => Promise.resolve(url === '/sessions/session-1'
    ? { data: { id: 'session-1', title: 'Workshop', status: 'scheduled', capacity: 5, registrationCount: 1 } }
    : { data: registrations }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/sessions/session-1']}><Routes><Route path="/sessions/:sessionId" element={<SessionDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>)
}

describe('session registration status', () => {
  it('shows a disabled confirmation for an existing registration', async () => {
    renderSession([{ id: 'registration-1' }])
    expect(await screen.findByRole('button', { name: 'Registration confirmed' })).toBeDisabled()
  })
  it('allows an attendee without a registration to register', async () => {
    renderSession([])
    expect(await screen.findByRole('button', { name: 'Register for session' })).toBeEnabled()
  })
})
