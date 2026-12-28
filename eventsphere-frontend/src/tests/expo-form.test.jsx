import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ExpoFormPage } from '../pages/dashboard/ExpoFormPage'
import { eventService } from '../services'
import { apiClient } from '../api/axiosClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function renderForm() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin/events/create']}>
        <Routes>
          <Route path="/admin/events/create" element={<ExpoFormPage />} />
          <Route path="/admin/events/:id" element={<h1>Expo saved</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function completeForm(user) {
  await user.type(screen.getByLabelText('Expo title *'), 'Sample Technology Expo')
  await user.type(screen.getByLabelText('Description *'), 'An example expo.')
  await user.type(screen.getByLabelText('Category *'), 'Technology')
  await user.type(screen.getByLabelText('Venue *'), 'Expo Centre')
  await user.type(screen.getByLabelText('City *'), 'Karachi')
  fireEvent.change(screen.getByLabelText('Start date *'), { target: { value: '2030-05-10' } })
  fireEvent.change(screen.getByLabelText('End date *'), { target: { value: '2030-05-11' } })
}

describe('expo creation', () => {
  it('uploads a selected cover and saves its URL with the expo', async () => {
    const originalUrl = globalThis.URL
    class TestUrl extends originalUrl {}
    TestUrl.createObjectURL = vi.fn(() => 'blob:expo-cover')
    TestUrl.revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', TestUrl)
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { url: '/api/v1/uploads/507f1f77bcf86cd799439012' } })
    const create = vi.spyOn(eventService, 'create').mockResolvedValue({ data: { id: 'example' } })
    const user = userEvent.setup()
    renderForm()
    await completeForm(user)
    await user.upload(screen.getByLabelText(/Expo image/), new File(['png'], 'expo.png', { type: 'image/png' }))
    expect(screen.getByRole('img', { name: 'Expo image preview' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create expo' }))
    expect(await screen.findByRole('heading', { name: 'Expo saved' })).toBeInTheDocument()
    expect(post.mock.calls[0][1].get('category')).toBe('expoCover')
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ coverImageUrl: '/api/v1/uploads/507f1f77bcf86cd799439012' }))
  })
  it('creates an expo with its selected details', async () => {
    const create = vi.spyOn(eventService, 'create').mockResolvedValue({ data: { id: 'example' } })
    const user = userEvent.setup()
    renderForm()
    await completeForm(user)
    await user.click(screen.getByRole('button', { name: 'Create expo' }))
    expect(await screen.findByRole('heading', { name: 'Expo saved' })).toBeInTheDocument()
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Sample Technology Expo',
        slug: 'sample-technology-expo',
        status: 'published',
        maxAttendees: 1000,
        registrationDeadline: null,
      }),
    )
  })
  it('does not show a visibility checkbox or manual status selector', () => {
    renderForm()
    expect(screen.queryByRole('checkbox', { name: 'Make this expo visible to visitors' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Status')).not.toBeInTheDocument()
  })
  it('rejects a registration deadline before today', async () => {
    renderForm()
    const deadline = screen.getByLabelText('Registration deadline')
    fireEvent.change(deadline, { target: { value: '2000-01-01' } })
    fireEvent.invalid(deadline)
    expect(deadline.validity.valid).toBe(false)
    expect(deadline.validationMessage).toBe('You cannot select a date before the current date.')
  })
  it('shows the venue scheduling conflict returned by the server', async () => {
    const message = 'An Expo is already scheduled at this venue during the selected date and time. Please select another time or venue.'
    vi.spyOn(eventService, 'create').mockRejectedValue({ message })
    const user = userEvent.setup()
    renderForm()
    await completeForm(user)
    await user.click(screen.getByRole('button', { name: 'Create expo' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })
  it('explains invalid date ranges without submitting', async () => {
    const create = vi.spyOn(eventService, 'create')
    const user = userEvent.setup()
    renderForm()
    await completeForm(user)
    fireEvent.change(screen.getByLabelText('End date *'), { target: { value: '2030-05-09' } })
    await user.click(screen.getByRole('button', { name: 'Create expo' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'end date must be on or after the start date',
    )
    expect(create).not.toHaveBeenCalled()
  })
})
