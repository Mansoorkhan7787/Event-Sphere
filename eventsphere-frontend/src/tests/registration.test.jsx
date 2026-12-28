import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RegisterPage } from '../pages/auth/LiveAuthPages'
import { useAppStore } from '../stores/useAppStore'

const originalRegister = useAppStore.getState().registerAccount
afterEach(() => {
  cleanup()
  useAppStore.setState({ registerAccount: originalRegister })
})

function renderRegistration() {
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/:role/dashboard" element={<h1>Registration complete</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}
async function completeForm(user, password = 'ValidPass123') {
  await user.type(screen.getByLabelText('Full name'), 'Test Example Person')
  await user.type(screen.getByLabelText('Email address'), 'person@example.com')
  await user.type(screen.getByLabelText('Password', { exact: true }), password)
  await user.type(screen.getByLabelText('Confirm password'), password)
  await user.click(screen.getByRole('checkbox'))
}

describe('live registration', () => {
  it('requires at least three characters in the full name', async () => {
    const user = userEvent.setup()
    renderRegistration()
    await user.type(screen.getByLabelText('Full name'), 'Al')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Enter at least 3 characters.')).toBeInTheDocument()
  })
  it('shows and hides each password independently without losing its value', async () => {
    const user = userEvent.setup()
    renderRegistration()
    const password = screen.getByLabelText('Password', { exact: true })
    const confirmation = screen.getByLabelText('Confirm password', { exact: true })
    await user.type(password, 'ValidPass123')
    await user.type(confirmation, 'ValidPass123')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(confirmation).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show confirm password' }))
    expect(confirmation).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveValue('ValidPass123')
    expect(confirmation).toHaveValue('ValidPass123')
  })
  it('explains a password rejected by the backend policy before submitting', async () => {
    const register = vi.fn()
    useAppStore.setState({ registerAccount: register })
    const user = userEvent.setup()
    renderRegistration()
    await completeForm(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Include an uppercase letter.')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })
  it.each(['attendee', 'exhibitor'])(
    'submits a valid %s registration and navigates',
    async (role) => {
      const register = vi.fn().mockResolvedValue({ role })
      useAppStore.setState({ registerAccount: register })
      const user = userEvent.setup()
      renderRegistration()
      await completeForm(user)
      await user.click(screen.getByRole('radio', { name: role }))
      await user.click(screen.getByRole('button', { name: 'Create account' }))
      expect(
        await screen.findByRole('heading', { name: 'Registration complete' }),
      ).toBeInTheDocument()
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ role, email: 'person@example.com', consent: true }),
      )
    },
  )
  it('shows field errors returned by the registration API', async () => {
    useAppStore.setState({
      registerAccount: vi.fn().mockRejectedValue({
        message: 'Please correct the submitted information.',
        errors: [{ field: 'body.email', message: 'Email cannot be used.' }],
      }),
    })
    const user = userEvent.setup()
    renderRegistration()
    await completeForm(user)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Email cannot be used.')).toBeInTheDocument()
  })
})
