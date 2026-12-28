import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LiveFloorPlan } from '../pages/dashboard/LivePlanning'
import { boothService, eventService } from '../services'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
beforeEach(() => { vi.spyOn(eventService, 'getById').mockResolvedValue({ data: { status: 'published' } }) })

function renderPlan(mode = 'admin') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/expos/1']}><Routes><Route path="/expos/:eventId" element={<LiveFloorPlan mode={mode} />} /></Routes></MemoryRouter></QueryClientProvider>)
}

it('shows separate empty states for booths and reservations', async () => {
  vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [] })
  vi.spyOn(boothService, 'getPendingReservations').mockResolvedValue({ data: [] })
  renderPlan()
  expect(await screen.findByText('No booths added yet')).toBeInTheDocument()
  expect(await screen.findByText('No pending reservations')).toBeInTheDocument()
  expect(screen.queryByRole('columnheader', { name: 'Booth' })).not.toBeInTheDocument()
})

it('explains that booth assignment is handled by the organizer', async () => {
  vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [{ id: 'b1', boothNumber: 'A1', category: 'Technology', status: 'available', positionX: 1, positionY: 2, width: 80, height: 60 }] })
  renderPlan('exhibitor')
  await userEvent.click(await screen.findByRole('button', { name: 'Select' }))
  expect(await screen.findByText(/booths are assigned by the organizer/i)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Reserve booth' })).not.toBeInTheDocument()
})

it('shows booth details and retains the select action', async () => {
  vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [{ id: 'b1', boothNumber: 'A1', category: 'Technology', status: 'available', positionX: 1, positionY: 2, width: 80, height: 60 }] })
  vi.spyOn(boothService, 'getPendingReservations').mockResolvedValue({ data: [] })
  renderPlan()
  expect(await screen.findByText('Technology')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Select' }))
  expect(screen.getByRole('heading', { name: 'Edit booth' })).toBeInTheDocument()
})

it('opens the booth form, scrolls to it, and focuses the booth number', async () => {
  vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [] })
  vi.spyOn(boothService, 'getPendingReservations').mockResolvedValue({ data: [] })
  const previous = Element.prototype.scrollIntoView
  const scroll = vi.fn()
  Element.prototype.scrollIntoView = scroll
  try {
    renderPlan()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add booth' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: 'Add booth' }))
    expect(screen.getByRole('heading', { name: 'Add booth' })).toBeInTheDocument()
    expect(screen.getByLabelText('Booth number')).toHaveFocus()
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }))
  } finally {
    Element.prototype.scrollIntoView = previous
  }
})

it('does not allow adding booths to a completed expo', async () => {
  eventService.getById.mockResolvedValue({ data: { status: 'completed' } })
  vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [] })
  vi.spyOn(boothService, 'getPendingReservations').mockResolvedValue({ data: [] })
  renderPlan()
  expect(await screen.findByText(/new booths cannot be added/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add booth' })).toBeDisabled()
})
