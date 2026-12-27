import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { SettingsPage } from '../pages/dashboard/LiveUtilityPages'
import { useAppStore } from '../stores/useAppStore'

const originalState = useAppStore.getState()
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useAppStore.setState(originalState)
})

function renderSettings(company = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SettingsPage company={company} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('account settings', () => {
  it.each(['attendee', 'exhibitor'])('uploads a selected photo for an %s account', async (role) => {
    useAppStore.setState({
      currentUser: { id: 'user-1', fullName: 'Test User', email: 'user@example.test', role },
      restoreSession: vi.fn().mockResolvedValue({}),
      setTheme: vi.fn(),
    })
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: vi.fn(() => 'blob:preview'),
        revokeObjectURL: vi.fn(),
      }),
    )
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: { url: '/api/v1/uploads/507f1f77bcf86cd799439011' } })
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ success: true })
    const user = userEvent.setup()
    renderSettings()
    await user.upload(
      screen.getByLabelText('Choose profile photo'),
      new File(['image'], 'photo.png', { type: 'image/png' }),
    )
    expect(screen.getByText(/save changes to upload/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/uploads', expect.any(FormData)))
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith(
        '/users/me',
        expect.objectContaining({ avatarUrl: '/api/v1/uploads/507f1f77bcf86cd799439011' }),
      ),
    )
  })
  it('rejects an unsupported photo before uploading', async () => {
    useAppStore.setState({
      currentUser: {
        id: 'user-1',
        fullName: 'Test User',
        email: 'user@example.test',
        role: 'attendee',
      },
    })
    const post = vi.spyOn(apiClient, 'post')
    const user = userEvent.setup({ applyAccept: false })
    renderSettings()
    await user.upload(
      screen.getByLabelText('Choose profile photo'),
      new File(['bad'], 'photo.svg', { type: 'image/svg+xml' }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent('PNG, JPG, JPEG or WebP')
    expect(post).not.toHaveBeenCalled()
  })
  it('shows saved preferences and submits updated settings', async () => {
    const restoreSession = vi.fn().mockResolvedValue({})
    const setTheme = vi.fn()
    useAppStore.setState({
      currentUser: {
        id: 'admin-1',
        fullName: 'Admin User',
        email: 'admin@example.test',
        role: 'admin',
        preferences: { theme: 'dark', emailNotifications: false, pushNotifications: true },
      },
      restoreSession,
      setTheme,
    })
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ success: true })
    const user = userEvent.setup()
    renderSettings()
    expect(screen.getByLabelText('Theme')).toHaveValue('dark')
    expect(screen.getByLabelText(/Email notifications/)).not.toBeChecked()
    expect(screen.getByLabelText(/In-app notifications/)).toBeChecked()
    await user.selectOptions(screen.getByLabelText('Theme'), 'light')
    await user.click(screen.getByLabelText(/Email notifications/))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/users/me/preferences', {
        theme: 'light',
        emailNotifications: true,
        pushNotifications: true,
      }),
    )
    await waitFor(() => expect(restoreSession).toHaveBeenCalled())
    expect(setTheme).toHaveBeenCalledWith('light')
  })
  it('shows an error if the account update fails', async () => {
    useAppStore.setState({
      currentUser: { id: 'admin-1', fullName: 'Admin User', email: 'admin@example.test' },
    })
    vi.spyOn(apiClient, 'patch').mockRejectedValue({ message: 'Database is not connected' })
    const user = userEvent.setup()
    renderSettings()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Database is not connected')
  })
})

describe('company profile settings', () => {
  it('loads and saves the existing company profile', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        id: 'company-1',
        companyName: 'Example Company',
        industry: 'Technology',
        contactEmail: 'company@example.test',
        publicContactEnabled: true,
      },
    })
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ success: true })
    const user = userEvent.setup()
    renderSettings(true)
    expect(await screen.findByDisplayValue('Example Company')).toBeInTheDocument()
    expect(screen.getByLabelText(/Allow public contact/)).toBeChecked()
    await user.clear(screen.getByLabelText('Industry'))
    await user.type(screen.getByLabelText('Industry'), 'Education')
    await user.type(screen.getByLabelText(/Contact phone/), '03001234567')
    await user.click(screen.getByRole('button', { name: 'Save company profile' }))
    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        '/profile/me',
        expect.objectContaining({
          companyName: 'Example Company',
          industry: 'Education',
          contactEmail: 'company@example.test',
          contactPhone: '03001234567',
          publicContactEnabled: true,
        }),
      ),
    )
  })
  it('shows a retry state when the profile cannot load', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue({ message: 'Database is not connected' })
    renderSettings(true)
    expect(await screen.findByText('Database is not connected')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save company profile' })).not.toBeInTheDocument()
  })
})
