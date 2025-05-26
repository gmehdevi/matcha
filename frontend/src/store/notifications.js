import { reactive } from 'vue'
import socket from '../services/socket.js'
import axios from 'axios'
import { authStore } from './auth'

const API = 'http://localhost:3000/'

export const notifications = reactive({
  list: [],

  init() {
    if (!authStore.token) return

    socket.on('connect', () => {
      socket.emit('notifications')
    })

    socket.on('new_message', (msgs) => {
      for (const m of msgs) {
        if (!this.list.find(n => n.id === m.message_id)) {
          this.list.push({
            id:      m.message_id,
            message: m.body,
            timeout: 3000
          })
        }
      }
    })
  },


  // fetch notification from the server get nortifications to display
  async fetch() {
    if (!authStore.token) return

    const API = meta.env.VITE_API_URL || 'http://localhost:3000/'
    try {
      const res = await axios.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${authStore.token}` }
      })
      this.list = res.data
    } catch (err) {
      console.error('Failed to fetch notifications', err)
    }
  },


  async markSeen(ids) {
    if (!ids || !ids.length) return
    try {
      await axios.put(
        `${API}/notifications/viewed`,
        { ids },
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      )
      for (const id of ids) {
        const idx = this.list.findIndex(n => n.id === id)
        if (idx !== -1) this.list.splice(idx, 1)
      }
    } catch (err) {
      console.error('Failed to mark seen', err)
    }
  }
})
