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
      >
        {{ error }}
      </v-alert>

      <v-list v-if="items.length" density="compact">
        <v-list-item
          v-for="item in items"
          :key="item.message_id"
          :class="{ matched: /matched/i.test(item.content), 'rounded-10': true }"
        >
          <v-list-item-title>{{ describe(item) }}</v-list-item-title>
          <v-list-item-subtitle>{{ formatDate(item.created_on) }}</v-list-item-subtitle>
        </v-list-item>
      </v-list>

      <div v-else class="empty">No recent activity.</div>

      <!-- Load More Button -->
      <div v-if="hasMore" class="mt-3">
        <v-btn
          block
          color="secondary"
          variant="plain"
          :loading="loadingMore"
          @click="loadMore"
        >
          Load More
        </v-btn>
      </div>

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

const page = ref(1)
const pageSize = 10
const hasMore = ref(false)
const loadingMore = ref(false)

function formatDate(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleString()
}

function describe(item) {
  const actorName = [item.sent_by].filter(Boolean).filter(i => i !== 'System').join(' ')
  const actor = item.by_user_id === currentUserId.value ? 'You' : actorName
  return `${actor} ${item.content}`
}

async function load() {
  if (!authStore.token) return
  error.value = ''

  try {
    // load user info
    const me = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    currentUserId.value = me.data?.auth_user_id ?? me.data?.id ?? null

    page.value = 1
    items.value = []

    await loadMore()
  } catch (err) {
    console.error(err)
    error.value = 'Could not load activity.'
  }
}

async function loadMore() {
  loadingMore.value = true

  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/notifications`,
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: {
          page: page.value,
          kind: 'notification, system_message'
        }
      }
    )

    const batch = Array.isArray(data) ? data : []
    items.value.push(...batch)

    // Determine if another page exists
    hasMore.value = batch.length === pageSize

    if (hasMore.value) {
      page.value++
    }
  } catch (err) {
    console.error(err)
    error.value = 'Could not load more activity.'
  }

  loadingMore.value = false
}

onMounted(load)
</script>

<style scoped>
.relation-history { width: 100%; }
.empty { color: #777; font-size: 0.9rem; }

.matched {
  background: linear-gradient(135deg, #ff9ecf, #ff6aa9, #ff3e8a);
  color: white !important;
  padding: 12px;
  border-radius: 12px !important;
  margin-bottom: 8px;

  /* Make icons pop a bit more */
  font-weight: 600;
  letter-spacing: 0.3px;
}

.matched .v-list-item-title,
.matched .v-list-item-subtitle {
  color: white !important;
}
</style>
