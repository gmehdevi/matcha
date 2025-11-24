import { ref } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'

const cachedTags = ref([])
const isLoaded = ref(false)
const defaults = ['#travel', '#music', '#sports', '#art', '#food', '#coding']

export function useTags() {
  async function loadTags() {
    if (isLoaded.value) return cachedTags.value
    if (!authStore.token) {
      cachedTags.value = defaults
      isLoaded.value = true
      return cachedTags.value
    }
    try {
      const { data } = await axios.get(
        `${import.meta.env.VITE_API_URL}/tags`,
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      )
      const list = Array.isArray(data) ? data : []
      const normalized = list.map(t => (t.startsWith('#') ? t : `#${t}`))
      cachedTags.value = normalized.length ? Array.from(new Set(normalized)) : defaults
    } catch {
      cachedTags.value = defaults
    } finally {
      isLoaded.value = true
    }
    return cachedTags.value
  }

  return { tags: cachedTags, loadTags }
}
