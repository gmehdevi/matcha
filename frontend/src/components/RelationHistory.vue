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
  const actorName = [item.sent_by].filter(Boolean).filter(i => i != 'System').join(' ')
  const actor = item.by_user_id === currentUserId.value ? 'You' : (actorName)

  return `${actor} ${item.content}`;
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
      `${import.meta.env.VITE_API_URL}/notifications`,
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: { kind: 'notification, system_message', },
      })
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
