import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { LoginPage } from '../pages/auth/LiveAuthPages'
import { useAppStore } from '../stores/useAppStore'

const originalLogin = useAppStore.getState().login
afterEach(() => {
  cleanup()
  useAppStore.setState({ login: originalLogin })
})

it('submits a short incorrect password and announces the lock message', async () => {
  const message =
    'Too many incorrect login attempts. Please try again after your 24-hour lock period ends.'
  const login = vi.fn().mockRejectedValue({ code: 'ACCOUNT_LOCKED', message })
  useAppStore.setState({ login })
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  )
  await user.type(screen.getByLabelText('Email address'), 'user@example.test')
  await user.type(screen.getByLabelText('Password'), 'bad')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(login).toHaveBeenCalledWith({ email: 'user@example.test', password: 'bad' })
})
