import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { useAppStore } from '../stores/useAppStore'

const originalState = useAppStore.getState()
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useAppStore.setState(originalState)
})

describe.each(['attendee', 'exhibitor'])('%s account menu', (role) => {
  it('shows the saved photo and signs out after the menu action', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    useAppStore.setState({
      currentUser: {
        id: 'user-1',
        fullName: 'Ayesha',
        email: 'ayesha@example.test',
        role,
        avatarUrl: '/api/v1/uploads/507f1f77bcf86cd799439011',
      },
      logout,
    })
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/${role}/dashboard`]}>
          <Routes>
            <Route path={`/${role}/dashboard`} element={<DashboardLayout allowedRole={role} />} />
            <Route path="/" element={<p>Signed out home</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const user = userEvent.setup()
    const account = screen.getByRole('button', { name: 'Account menu' })
    expect(account.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('/api/v1/uploads/507f1f77bcf86cd799439011'),
    )
    expect(account).toHaveAttribute('aria-expanded', 'false')
    await user.click(account)
    expect(account).toHaveAttribute('aria-expanded', 'true')
    await user.click(
      within(document.getElementById('account-menu-actions')).getByRole('button', {
        name: /sign out/i,
      }),
    )
    await waitFor(() => expect(logout).toHaveBeenCalledOnce())
    expect(await screen.findByText('Signed out home')).toBeInTheDocument()
  })
})
