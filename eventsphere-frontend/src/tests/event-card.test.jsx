import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { EventCard } from '../components/EventCard'

afterEach(cleanup)

it('uses the expo image and opens the complete description', async () => {
  const description = 'A detailed event description. '.repeat(15)
  render(<MemoryRouter><EventCard event={{ id: 'expo-1', title: 'Technology Expo', image: '/api/v1/uploads/507f1f77bcf86cd799439012', description, category: 'Technology', status: 'published', date: '29 Dec 2026', city: 'Lahore' }} /></MemoryRouter>)
  expect(screen.getByRole('img', { name: 'Technology Expo expo' })).toHaveAttribute('src', expect.stringContaining('/api/v1/uploads/507f1f77bcf86cd799439012'))
  await userEvent.click(screen.getByRole('button', { name: /show more about technology expo/i }))
  expect(within(screen.getByRole('dialog')).getByText(description.trim())).toBeInTheDocument()
})
