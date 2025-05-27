import { io } from 'socket.io-client'
import { authStore } from '../store/auth'

const socket = io('http://localhost:3000', {
  path: '/socket.io',
  transports: ['websocket'],
  autoConnect: false,
})

export function connectSocket() {
  socket.connect();
}

export default socket
