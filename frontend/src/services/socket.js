import { io } from 'socket.io-client'
import { authStore } from '../store/auth'

const socket = io('http://localhost:3000', {
  path: '/socket.io',
  transports: ['websocket'],
  autoConnect: false,
})

export function connectSocket() {
  if (!authStore.token) return
  socket.auth = { token: authStore.token }
  socket.connect()
}

export default socket
