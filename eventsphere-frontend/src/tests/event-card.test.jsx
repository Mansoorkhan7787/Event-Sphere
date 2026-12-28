import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { EventCard } from '../components/EventCard'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('uses the expo image and opens the complete description', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(60)
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(120)
  const description = 'A detailed event description. '.repeat(15)
  render(<MemoryRouter><EventCard event={{ id: 'expo-1', title: 'Technology Expo', image: '/api/v1/uploads/507f1f77bcf86cd799439012', description, category: 'Technology', status: 'published', date: '29 Dec 2026', city: 'Lahore' }} /></MemoryRouter>)
  expect(screen.getByRole('img', { name: 'Technology Expo expo' })).toHaveAttribute('src', expect.stringContaining('/api/v1/uploads/507f1f77bcf86cd799439012'))
  await userEvent.click(screen.getByRole('button', { name: /show more about technology expo/i }))
  expect(within(screen.getByRole('dialog')).getByText(description.trim())).toBeInTheDocument()
})

it('shows the button only when the description overflows, including after resizing', () => {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(60)
  let contentHeight = 30
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => contentHeight)
  render(<MemoryRouter><EventCard event={{ id: 'expo-1', title: 'Local Expo', description: 'A short description.', category: 'Technology', status: 'published', date: '29 Dec 2026', city: 'Lahore' }} /></MemoryRouter>)
  expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()
  contentHeight = 90
  fireEvent(window, new Event('resize'))
  expect(screen.getByRole('button', { name: /show more/i })).toBeInTheDocument()
  contentHeight = 30
  fireEvent(window, new Event('resize'))
  expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()
})
