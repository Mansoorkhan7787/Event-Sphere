import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { NotificationsPage } from '../pages/dashboard/LiveCommunicationPages'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('opens the referenced application and marks the notification as read', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [{ id: 'n1', title: 'New exhibitor application', message: 'Please review', type: 'applicationSubmitted', relatedEntityId: 'app-1', relatedEntityType: 'ExhibitorApplication', createdAt: '2026-01-01', isRead: false }], pagination: { page: 1, total: 1, pages: 1, unreadCount: 1 } })
  const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({})
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/admin/notifications']}><Routes><Route path="/admin/notifications" element={<NotificationsPage />} /><Route path="/admin/applications/:id" element={<p>Application details opened</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  await userEvent.click(await screen.findByRole('link', { name: /New exhibitor application/ }))
  expect(screen.getByText('Application details opened')).toBeInTheDocument()
  expect(patch).toHaveBeenCalledWith('/notifications/n1/read')
})

it('opens the exact account list entry, with a useful fallback for older notifications', async () => {
  const items = [
    { id: 'n1', title: 'New account registered', message: 'A new exhibitor account has registered.', type: 'accountRegistered', relatedEntityType: 'ExhibitorAccount', relatedEntityId: '507f1f77bcf86cd799439012', createdAt: '2026-01-01', isRead: true },
    { id: 'n2', title: 'Older account', message: 'A new attendee account has registered.', type: 'accountRegistered', createdAt: '2026-01-01', isRead: true },
  ]
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: items, pagination: { page: 1, total: 2, pages: 1, unreadCount: 0 } })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  function Destination() { const location = useLocation(); return <p>{location.pathname}{location.search}</p> }
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/admin/notifications']}><Routes><Route path="/admin/notifications" element={<NotificationsPage />} /><Route path="/admin/exhibitors" element={<Destination />} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByRole('link', { name: /Older account/ })).toHaveAttribute('href', '/admin/attendees')
  await userEvent.click(screen.getByRole('link', { name: /New account registered/ }))
  expect(screen.getByText('/admin/exhibitors?accountId=507f1f77bcf86cd799439012')).toBeInTheDocument()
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
