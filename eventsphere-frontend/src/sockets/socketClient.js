import { io } from 'socket.io-client'
import { queryClient } from '../api/queryClient'
import { refreshSession } from '../api/axiosClient'
import { env } from '../config/env'
let socket
let fallbackTimer
let authRetryAttempted = false
let connectionRequested = false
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
      authRetryAttempted = false
      stopFallback()
      queryClient.invalidateQueries()
    })
    socket.on('disconnect', startFallback)
    socket.on('connect_error', (error) => {
      startFallback()
      if (!['Invalid session', 'Authentication required'].includes(error?.message) || authRetryAttempted) return
      authRetryAttempted = true
      refreshSession().then(() => {
        if (connectionRequested && !socket.connected) socket.connect()
      }).catch(() => {
        // Keep the polling fallback; an expired or revoked session needs sign-in.
      })
    })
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
  connectionRequested = true
  if (!socket.connected) socket.connect()
  return socket
}
export function disconnectSocket() {
  connectionRequested = false
  authRetryAttempted = false
  stopFallback()
  socket?.disconnect()
  stopFallback()
}
export function getSocket() {
  return socket
}
