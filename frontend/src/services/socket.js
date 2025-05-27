import { io } from 'socket.io-client'
import { authStore } from '../store/auth'

const socket = io('http://localhost:3000', {
  path: '/socket.io',
  transports: ['websocket'],
  autoConnect: false,
})

export function connectSocket() {
<<<<<<< HEAD
  if (!authStore.token) return
  socket.auth = { token: authStore.token }
  socket.connect()
=======
  socket.connect();
>>>>>>> 0b8baaf560807320e4395ab4c1b7bbe7f37b6732
}

export default socket
