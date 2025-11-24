import { reactive } from 'vue'

export const errorStore = reactive({
  message: '',
  set(msg) {
    this.message = msg || ''
  },
  clear() {
    this.message = ''
  }
})
