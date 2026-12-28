import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { RouteScrollManager } from '../components/RouteScrollManager'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

function renderRoutes() {
  render(<MemoryRouter initialEntries={['/events']}><RouteScrollManager /><nav><Link to="/exhibitors/company">Profile</Link><Link to="/events?category=tech">Filter</Link><Link to="/events/one#floor-plan">Floor plan</Link></nav><Routes><Route path="/events" element={<p>Events</p>} /><Route path="/exhibitors/company" element={<p>Profile page</p>} /><Route path="/events/one" element={<section id="floor-plan">Map</section>} /></Routes></MemoryRouter>)
}

it('moves to the top on page navigation but not on a filter change', () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  renderRoutes()
  scroll.mockClear()
  fireEvent.click(screen.getByRole('link', { name: 'Filter' }))
  expect(scroll).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('link', { name: 'Profile' }))
  expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
})

it('opens a requested page section rather than overriding it with the top', async () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const intoView = vi.fn()
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, writable: true, value: intoView })
  renderRoutes()
  scroll.mockClear()
  fireEvent.click(screen.getByRole('link', { name: 'Floor plan' }))
  await waitFor(() => expect(intoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' }))
  expect(scroll).not.toHaveBeenCalled()
})
