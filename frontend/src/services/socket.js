// src/services/socket.js
import { io } from 'socket.io-client'
import { authStore } from '../store/auth'

const socket = io('ws://localhost:3000', {
  path: '/socket.io',
  transports: ['websocket'],
  auth: { token: authStore.token }
})

export default socket
