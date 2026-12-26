import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '../components/ThemeToggle'
import { FloorPlan } from '../features/floorplan/FloorPlan'
import { EventsPage } from '../pages/public/EventsPage'
import { HomePage } from '../pages/public/HomePage'
import { useAppStore } from '../stores/useAppStore'

beforeEach(() => {
  useAppStore.setState({
    theme: 'system',
    selectedBooth: null,
    bookmarks: ['s2'],
    registrations: ['global-tech-2027'],
  })
})

afterEach(cleanup)

const renderPage = (page) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('EventSphere frontend', () => {
  it('renders the public value proposition and key calls to action', () => {
    renderPage(<HomePage />)
    expect(screen.getByRole('heading', { name: /where industries connect/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /explore upcoming expos/i })).toHaveAttribute(
      'href',
      '/events',
    )
    expect(screen.getByText(/one operating view/i)).toBeInTheDocument()
  })

  it('filters the expo directory by title', async () => {
    const user = userEvent.setup()
    renderPage(<EventsPage />)
    await user.type(
      screen.getByPlaceholderText(/search by event, category, or city/i),
      'HealthFront',
    )
    expect(
      await screen.findByRole('heading', { name: /healthfront innovation forum/i }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /global tech nexus/i })).not.toBeInTheDocument()
    })
  })

  it('supports exhibitor booth selection with status-aware actions', async () => {
    const user = userEvent.setup()
    render(<FloorPlan mode="exhibitor" />)
    await user.click(screen.getByRole('button', { name: /a-02, available/i }))
    const panel = screen.getByRole('heading', { name: 'A-02' }).closest('aside')
    expect(within(panel).getByRole('button', { name: /reserve this booth/i })).toBeEnabled()
  })

  it('cycles the persisted theme preference', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button', { name: /theme: system/i }))
    expect(useAppStore.getState().theme).toBe('light')
  })
})
