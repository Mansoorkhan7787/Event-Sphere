import { beforeEach, expect, it, vi } from 'vitest'

const handlers = vi.hoisted(() => ({}))
const socket = vi.hoisted(() => ({
  connected: false,
  on: vi.fn((name, fn) => {
    handlers[name] = fn
  }),
  connect: vi.fn(),
  disconnect: vi.fn(),
}))
const invalidateQueries = vi.hoisted(() => vi.fn())
const refetchQueries = vi.hoisted(() => vi.fn())
const refreshSession = vi.hoisted(() => vi.fn())
vi.mock('socket.io-client', () => ({ io: vi.fn(() => socket) }))
vi.mock('../api/queryClient', () => ({ queryClient: { invalidateQueries, refetchQueries } }))
vi.mock('../api/axiosClient', () => ({ refreshSession }))
import { connectSocket, disconnectSocket } from '../sockets/socketClient'

beforeEach(() => {
  invalidateQueries.mockClear()
  socket.connect.mockClear()
  socket.disconnect.mockClear()
  refetchQueries.mockClear()
  refreshSession.mockReset()
})

it('refreshes an expired session and reconnects once', async () => {
  refreshSession.mockResolvedValue({})
  connectSocket()
  handlers.connect_error({ message: 'Invalid session' })
  await vi.waitFor(() => expect(refreshSession).toHaveBeenCalledOnce())
  await vi.waitFor(() => expect(socket.connect).toHaveBeenCalledTimes(2))
  handlers.connect_error({ message: 'Invalid session' })
  expect(refreshSession).toHaveBeenCalledOnce()
  disconnectSocket()
})

it('does not reconnect after sign out while a refresh is pending', async () => {
  let resolveRefresh
  refreshSession.mockReturnValue(new Promise((resolve) => { resolveRefresh = resolve }))
  connectSocket()
  handlers.connect_error({ message: 'Authentication required' })
  disconnectSocket()
  resolveRefresh()
  await Promise.resolve()
  expect(socket.connect).toHaveBeenCalledOnce()
})

it('refreshes active screens while reconnecting and stops after reconnection', () => {
  vi.useFakeTimers()
  connectSocket()
  handlers.connect_error()
  handlers.disconnect()
  vi.advanceTimersByTime(10000)
  expect(refetchQueries).toHaveBeenCalledTimes(1)
  expect(refetchQueries).toHaveBeenCalledWith({ type: 'active' })
  handlers.connect()
  vi.advanceTimersByTime(20000)
  expect(refetchQueries).toHaveBeenCalledTimes(1)
  disconnectSocket()
  vi.useRealTimers()
})

it('refreshes live data after reconnect and updates notifications across tabs', () => {
  connectSocket()
  expect(socket.connect).toHaveBeenCalledOnce()
  handlers.connect()
  expect(invalidateQueries).toHaveBeenCalledWith()
  handlers['notification:new']()
  handlers['notification:changed']()
  expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['notifications'] })
  expect(invalidateQueries).toHaveBeenCalledTimes(3)
  disconnectSocket()
  expect(socket.disconnect).toHaveBeenCalledOnce()
})
