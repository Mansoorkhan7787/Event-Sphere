import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { PublicLayout } from '../layouts/PublicLayout'
import { useAppStore } from '../stores/useAppStore'

const initialState = useAppStore.getState()
afterEach(() => { cleanup(); useAppStore.setState(initialState) })

it('offers the signed-in attendee a return to their dashboard', () => {
  useAppStore.setState({ currentUser: { role: 'attendee' } })
  render(<MemoryRouter><PublicLayout /></MemoryRouter>)
  const links = screen.getAllByRole('link', { name: 'My dashboard', hidden: true })
  expect(links.length).toBeGreaterThan(0)
  expect(links[0]).toHaveAttribute('href', '/attendee/dashboard')
  expect(screen.queryByRole('link', { name: 'Log in', hidden: true })).not.toBeInTheDocument()
})
