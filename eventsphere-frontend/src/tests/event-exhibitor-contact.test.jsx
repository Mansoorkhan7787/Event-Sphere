import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/axiosClient'
import { boothService, exhibitorService } from '../services'
import { useAppStore } from '../stores/useAppStore'
import { ExhibitorProfilePage } from '../pages/public/ExhibitorProfilePage'

vi.mock('../config/env', () => ({ env: { useMocks: false, apiBaseUrl: 'http://localhost:5000/api/v1' } }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('event exhibitor profile', () => {
  it('shows the allocated booth and starts an event-scoped inquiry', async () => {
    useAppStore.setState({ currentUser: { id: 'attendee', role: 'attendee' } })
    vi.spyOn(exhibitorService, 'getById').mockResolvedValue({ data: { id: 'exhibitor-1', userId: 'user-1', name: 'Example', initials: 'EX', publicContactEnabled: true } })
    vi.spyOn(boothService, 'getByEvent').mockResolvedValue({ data: [{ id: 'booth-1', boothNumber: 'A1', status: 'allocated', allocatedExhibitorId: 'exhibitor-1' }] })
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] })
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'conversation-1' } })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/exhibitors/exhibitor-1?eventId=expo-1']}><Routes><Route path="/exhibitors/:exhibitorId" element={<ExhibitorProfilePage />} /><Route path="/attendee/messages" element={<p>Messages</p>} /></Routes></MemoryRouter></QueryClientProvider>)
    expect(await screen.findByText(/A1/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View floor plan' })).toHaveAttribute('href', '/events/expo-1#floor-plan')
    await userEvent.click(screen.getByRole('button', { name: 'Send inquiry' }))
    expect(post).toHaveBeenCalledWith('/conversations', { participantId: 'user-1', expoId: 'expo-1' })
  })
})
