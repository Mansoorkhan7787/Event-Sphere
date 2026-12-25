import { io } from 'socket.io-client'
import { queryClient } from '../api/queryClient'
import { env } from '../config/env'
let socket
export function connectSocket() {
  if (!socket) {
    socket = io(env.socketUrl, { withCredentials: true, autoConnect: false })
    socket.on('connect', () => queryClient.invalidateQueries())
    socket.on('resource:changed', () => queryClient.invalidateQueries())
    socket.on('notification:new', () => queryClient.invalidateQueries({ queryKey: ['notifications'] }))
    socket.on('notification:changed', () => queryClient.invalidateQueries({ queryKey: ['notifications'] }))
    socket.on('message:new', () => queryClient.invalidateQueries({ queryKey: ['conversations'] }))
    socket.on('conversation:changed', () => queryClient.invalidateQueries({ queryKey: ['conversations'] }))
  }
  if (!socket.connected) socket.connect()
  return socket
}
export function disconnectSocket() { socket?.disconnect() }
export function getSocket() { return socket }
