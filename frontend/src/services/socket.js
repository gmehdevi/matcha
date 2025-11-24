// src/services/socket.js
import { io } from 'socket.io-client'
import { authStore } from '../store/auth'

const socket = io(
  import.meta.env.VITE_WS_URL || 'http://localhost:3000',
  {
    path: '/socket.io',
    transports: ['websocket'],
    autoConnect: false,
  }
)

export function connectSocket() {
  if (!authStore.token) return

  if (socket.connected || socket.connecting) return

  socket.auth = { token: authStore.token }
  socket.connect()
}

export function disconnectSocket() {
  socket.removeAllListeners()

  if (socket.connected || socket.connecting) {
    socket.disconnect()
  }
}

export default socket
