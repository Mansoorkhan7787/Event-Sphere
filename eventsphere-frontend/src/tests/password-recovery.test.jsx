import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ForgotPasswordPage, ResetPasswordPage } from '../pages/auth/LiveAuthPages'
import { authService } from '../services/authService'
import { toast } from 'sonner'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('password recovery pages', () => {
  it('submits the email and displays the neutral confirmation', async () => {
    const send = vi.spyOn(authService, 'forgotPassword').mockResolvedValue({ success: true })
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Email address'), 'reader@example.test')
    await user.click(screen.getByRole('button', { name: 'Send reset instructions' }))
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(send).toHaveBeenCalledWith('reader@example.test')
  })
  it('rejects weak passwords before calling the reset API', async () => {
    const reset = vi.spyOn(authService, 'resetPassword').mockResolvedValue({ success: true })
    const error = vi.spyOn(toast, 'error').mockImplementation(() => {})
    render(<MemoryRouter initialEntries={['/reset-password?token=valid-token']}><ResetPasswordPage /></MemoryRouter>)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('New password'), 'weakpassword')
    await user.type(screen.getByLabelText('Confirm password'), 'weakpassword')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    await waitFor(() => expect(error).toHaveBeenCalledWith('Include an uppercase letter.'))
    expect(reset).not.toHaveBeenCalled()
  })
  it('sends a valid token and matching strong password', async () => {
    const reset = vi.spyOn(authService, 'resetPassword').mockResolvedValue({ success: true })
    render(<MemoryRouter initialEntries={['/reset-password?token=valid-token']}><ResetPasswordPage /></MemoryRouter>)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('New password'), 'StrongPass123')
    await user.type(screen.getByLabelText('Confirm password'), 'StrongPass123')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('heading', { name: 'Password updated' })).toBeInTheDocument()
    expect(reset).toHaveBeenCalledWith('valid-token', 'StrongPass123')
  })
})
