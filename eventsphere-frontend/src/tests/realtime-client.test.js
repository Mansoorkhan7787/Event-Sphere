import { beforeEach, expect, it, vi } from 'vitest'

const handlers = vi.hoisted(() => ({}))
const socket = vi.hoisted(() => ({ connected: false, on: vi.fn((name, fn) => { handlers[name] = fn }), connect: vi.fn(), disconnect: vi.fn() }))
const invalidateQueries = vi.hoisted(() => vi.fn())
vi.mock('socket.io-client', () => ({ io: vi.fn(() => socket) }))
vi.mock('../api/queryClient', () => ({ queryClient: { invalidateQueries } }))
import { connectSocket, disconnectSocket } from '../sockets/socketClient'

beforeEach(() => { invalidateQueries.mockClear(); socket.connect.mockClear(); socket.disconnect.mockClear() })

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
