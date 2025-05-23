import { reactive } from 'vue'
import { messageService } from '../services/messageService'

export const notifications = reactive({
  list: [],

  // load all unseen notifications from server
  async fetch(page = 1) {
    try {
      const msgs = await messageService.fetchNotifications(page)
      // Dedupe by id
      const existingIds = new Set(this.list.map(n => n.message_id))
      msgs.forEach(m => {
        if (!existingIds.has(m.message_id)) {
          this.list.push({ 
            id:        m.message_id,
            type:      'info',            // or derive from m.kind
            message:   m.body,            // adjust field name
            timeout:   8000,
          })
        }
      })
    } catch (err) {
      console.error('Failed to fetch notifications', err)
    }
  },

  // remove and inform backend that these were seen
  async markSeen(ids = []) {
    try {
      await messageService.markSeen(ids)
      // remove locally
      ids.forEach(id => {
        const i = this.list.findIndex(n => n.id === id)
        if (i !== -1) this.list.splice(i, 1)
      })
    } catch (err) {
      console.error('Failed to mark notifications seen', err)
    }
  },

  // utility: clear all
  clear() {
    this.list.splice(0, this.list.length)
  }
})
