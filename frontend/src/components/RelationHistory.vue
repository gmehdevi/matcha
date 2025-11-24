<template>
  <v-card class="relation-history" elevation="2">
    <v-card-title>Recent Activity</v-card-title>
    <v-divider />
    <v-card-text>
      <v-alert
        v-if="error"
        type="error"
        density="compact"
        class="mb-2"
      >{{ error }}</v-alert>
      <v-list v-if="items.length" density="compact">
        <v-list-item v-for="item in items" :key="item.message_id">
          <v-list-item-title>{{ describe(item) }}</v-list-item-title>
          <v-list-item-subtitle>{{ formatDate(item.created_on) }}</v-list-item-subtitle>
        </v-list-item>
      </v-list>
      <div v-else class="empty">No recent activity.</div>
    </v-card-text>
  </v-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'

const items = ref([])
const error = ref('')
const currentUserId = ref(null)

function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return d.toLocaleString()
}

function describe(item) {
  const actorName = [item.by_first_name, item.by_last_name].filter(Boolean).join(' ')
  const targetName = [item.for_first_name, item.for_last_name].filter(Boolean).join(' ')
  const actor = item.by_user_id === currentUserId.value ? 'You' : (actorName || 'Someone')
  const target = item.for_user_id === currentUserId.value ? 'you' : (targetName || 'someone')

  const likeEmoji = '❤️'
  const unlikeEmoji = '💔'
  const viewEmoji = '👀'
  const blockEmoji = '🚫'
  const reportEmoji = '🚩'

  const lower = (item.content || '').toLowerCase()
  if (lower.includes('viewed')) {
    return `${viewEmoji} ${actor} viewed ${target}'s profile`
  }
  if (lower.includes('liked')) {
    return `${likeEmoji} ${actor} liked ${target}'s profile`
  }
  if (lower.includes('unliked')) {
    return `${unlikeEmoji} ${actor} unliked ${target}`
  }
  if (lower.includes('block')) {
    return `${blockEmoji} ${actor} blocked ${target}`
  }
  if (lower.includes('report')) {
    return `${reportEmoji} ${actor} reported ${target}`
  }
  return `${actor} → ${target}`
}

async function load() {
  if (!authStore.token) return
  error.value = ''
  try {
    const me = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    currentUserId.value = me.data?.auth_user_id ?? me.data?.id ?? null

    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/relations/history`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    items.value = Array.isArray(data) ? data : []
  } catch {
    error.value = 'Could not load activity.'
  }
}

onMounted(load)
</script>

<style scoped>
.relation-history { width: 100%; }
.empty { color: #777; font-size: 0.9rem; }
</style>
