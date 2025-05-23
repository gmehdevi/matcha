import axios from 'axios'
import { authStore } from '../store/auth'

const API = import.meta.env.VITE_API_URL

export const messageService = {
  async fetchNotifications(page = 1) {
    const resp = await axios.get(`${API}/messages`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: {
        kind: 'notification',  // only notifications
        seen: false,           // only unseen
        page,
      }
    })
    return resp.data
  },

  async markSeen(ids = []) {
    if (!ids.length) return
    await axios.put(
      `${API}/messages/viewed`,
      { ids },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
  }
}
