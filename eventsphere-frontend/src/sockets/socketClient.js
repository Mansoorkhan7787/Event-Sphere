import { io } from 'socket.io-client'
import { queryClient } from '../api/queryClient'
import { env } from '../config/env'
let socket
let fallbackTimer
function stopFallback() {
  if (fallbackTimer) clearInterval(fallbackTimer)
  fallbackTimer = undefined
}
function startFallback() {
  if (fallbackTimer) return
  fallbackTimer = setInterval(() => queryClient.refetchQueries({ type: 'active' }), 10000)
}
export function connectSocket() {
  if (!socket) {
    socket = io(env.socketUrl, { withCredentials: true, autoConnect: false })
    socket.on('connect', () => {
      stopFallback()
      queryClient.invalidateQueries()
    })
    socket.on('disconnect', startFallback)
    socket.on('connect_error', startFallback)
    socket.on('resource:changed', () => queryClient.invalidateQueries())
    socket.on('notification:new', () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    )
    socket.on('notification:changed', () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    )
    socket.on('message:new', () => queryClient.invalidateQueries({ queryKey: ['conversations'] }))
    socket.on('conversation:changed', () =>
      queryClient.invalidateQueries({ queryKey: ['conversations'] }),
    )
  }
  if (!socket.connected) socket.connect()
  return socket
}
export function disconnectSocket() {
  stopFallback()
  socket?.disconnect()
  stopFallback()
}
export function getSocket() {
  return socket
}
