import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { SupportPage } from '../pages/dashboard/LiveUtilityPages'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('keeps a failed submission so the user can retry, then clears it after success', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
  const post = vi
    .spyOn(apiClient, 'post')
    .mockRejectedValueOnce({ message: 'Connection failed' })
    .mockResolvedValueOnce({ success: true })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <SupportPage />
    </QueryClientProvider>,
  )
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Subject'), 'A suggestion')
  await user.type(screen.getByLabelText('Description'), 'Please improve the schedule')
  await user.click(screen.getByRole('button', { name: 'Submit request' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Connection failed')
  expect(screen.getByLabelText('Subject')).toHaveValue('A suggestion')
  await user.click(screen.getByRole('button', { name: 'Submit request' }))
  await waitFor(() => expect(screen.getByLabelText('Subject')).toHaveValue(''))
  expect(post).toHaveBeenCalledTimes(2)
})

it('shows public inquiries to an admin and resolves them through the contact endpoint', async () => {
  vi.spyOn(apiClient, 'get').mockImplementation((path) =>
    Promise.resolve({
      data:
        path === '/contact'
          ? [
              {
                id: 'inquiry-1',
                subject: 'Technical inquiry',
                fullName: 'Test Visitor',
                email: 'visitor@example.test',
                description: 'Please help',
                status: 'open',
              },
            ]
          : [],
    }),
  )
  const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ success: true })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <SupportPage admin />
    </QueryClientProvider>,
  )
  expect(await screen.findByText(/Test Visitor/)).toBeInTheDocument()
  await userEvent.setup().click(screen.getByRole('button', { name: 'Resolve' }))
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/contact/inquiry-1/resolve'))
})

it('loads older website inquiries on the next page', async () => {
  const get = vi.spyOn(apiClient, 'get').mockImplementation((path, options) =>
    Promise.resolve({
      data:
        path === '/contact'
          ? [
              {
                id: `inquiry-${options.params.page}`,
                subject: `Page ${options.params.page}`,
                fullName: 'Visitor',
                email: 'visitor@example.test',
                description: 'Test inquiry',
                status: 'open',
              },
            ]
          : [],
      pagination: { pages: path === '/contact' ? 2 : 1 },
    }),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <SupportPage admin />
    </QueryClientProvider>,
  )
  await userEvent
    .setup()
    .click(await screen.findByRole('button', { name: 'Next Website inquiries page' }))
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith('/contact', { params: { limit: 25, page: 2 } }),
  )
  expect(await screen.findByText('Page 2')).toBeInTheDocument()
})
