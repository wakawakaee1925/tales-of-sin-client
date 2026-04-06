import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'

const SERVER_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) throw new Error('Socket not connected. Call connectSocket() first.')
  return socket
}

export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket

  socket = io(SERVER_URL, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: true,
  })

  socket.on('connect',         () => console.log('[Socket] Connected:', socket?.id))
  socket.on('disconnect',      (r) => console.log('[Socket] Disconnected:', r))
  socket.on('connect_error',   (e) => console.error('[Socket] Error:', e.message))

  return socket
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
