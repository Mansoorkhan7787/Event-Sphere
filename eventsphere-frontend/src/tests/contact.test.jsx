import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { ContactPage } from '../pages/public/InfoPages'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('keeps an inquiry when saving fails and confirms only after success', async () => {
  const post = vi
    .spyOn(apiClient, 'post')
    .mockRejectedValueOnce({ message: 'Service unavailable' })
    .mockResolvedValueOnce({ success: true })
  render(<ContactPage />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Full name'), 'Test User')
  await user.type(screen.getByLabelText('Work email'), 'test@example.com')
  await user.selectOptions(screen.getByLabelText('Subject'), 'Technical inquiry')
  await user.type(screen.getByLabelText('Message'), 'Please help with my account')
  await user.click(screen.getByRole('button', { name: /send inquiry/i }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
  expect(screen.getByLabelText('Message')).toHaveValue('Please help with my account')
  await user.click(screen.getByRole('button', { name: /send inquiry/i }))
  expect(await screen.findByText(/your inquiry has been received/i)).toBeInTheDocument()
  expect(post).toHaveBeenCalledTimes(2)
})
