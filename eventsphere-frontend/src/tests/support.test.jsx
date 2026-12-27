import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { SupportPage } from '../pages/dashboard/LiveUtilityPages'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('keeps a failed submission so the user can retry, then clears it after success', async () => {
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
  const post = vi.spyOn(apiClient, 'post').mockRejectedValueOnce({ message: 'Connection failed' }).mockResolvedValueOnce({ success: true })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><SupportPage /></QueryClientProvider>)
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
