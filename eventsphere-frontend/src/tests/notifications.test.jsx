import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { NotificationsPage } from '../pages/dashboard/LiveCommunicationPages'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('shows the full unread total and loads older notification pages', async () => {
  const get = vi.spyOn(apiClient, 'get').mockImplementation((_url, { params }) =>
    Promise.resolve({
      data: [
        {
          id: String(params.page),
          title: `Notification page ${params.page}`,
          message: 'Update',
          createdAt: '2026-01-01T00:00:00Z',
          isRead: false,
        },
      ],
      pagination: { page: params.page, total: 153, pages: 8, unreadCount: 127 },
    }),
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const user = userEvent.setup()
  expect(await screen.findByText('Notification page 1')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Unread 127/ })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Next' }))
  expect(await screen.findByText('Notification page 2')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /Unread/ }))
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith('/notifications', {
      params: { page: 1, limit: 20, filter: 'unread' },
    }),
  )
})
