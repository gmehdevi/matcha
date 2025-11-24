<!-- src/components/UserModal.vue -->
<template>
  <v-card class="modal-card">
    <v-toolbar flat color="primary" dark>
      <v-btn icon @click="onClose">
        <v-icon>mdi-close</v-icon>
      </v-btn>
      <v-toolbar-title class="text-center flex-grow-1">
        {{ user ? `${user.first_name} ${user.last_name}` : 'Loading…' }}
      </v-toolbar-title>
    </v-toolbar>

    <v-divider />

    <div v-if="loading" class="loading-container">
      <v-progress-circular indeterminate color="primary" size="48" />
    </div>

    <v-card-text v-else class="content-container">
      <ProfileView :user="user" />
    </v-card-text>

    <v-divider />

    <v-card-actions v-if="!loading" class="actions-container">
      <v-alert
        v-if="likeError"
        type="warning"
        density="compact"
        class="mb-2"
      >
        {{ likeError }}
      </v-alert>
      <v-btn color="error" @click="onAction('unliked')">
        <v-icon left>mdi-close</v-icon> Unlike
      </v-btn>

      <v-btn color="secondary" @click="onReport">
        <v-icon left>mdi-flag</v-icon> Report
      </v-btn>

      <v-btn color="warning" @click="onBlock">
        <v-icon left>mdi-block-helper</v-icon> Block
      </v-btn>

      <v-btn
        color="primary"
        :disabled="!canLike"
        @click="onAction('liked')"
      >
        <v-icon left>mdi-heart</v-icon> Like
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'
import ProfileView from '../components/ProfileView.vue'

const props = defineProps({
  id: { type: [String, Number], required: true },
  canLike: { type: Boolean, default: true }
})
const emit = defineEmits(['close','action'])

const user    = ref(null)
const loading = ref(true)
const API     = import.meta.env.VITE_API_URL
const likeError = ref('')

// Post a "viewed" relation
async function postView() {
  if (!authStore.token) return
  try {
    await axios.post(
      `${API}/relations/${props.id}`,
      { status: 'viewed' },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
  } catch {
    // ignore
  }
}

async function loadUser() {
  loading.value = true
  try {
    const { data } = await axios.get(
      `${API}/users/${props.id}`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    user.value = { ...data, is_connected: Boolean(data.is_connected) }
    // Once loaded, record that this profile was viewed
    await postView()
  } catch {
    emit('close')
  } finally {
    loading.value = false
  }
}

function onClose() {
  emit('close')
}

async function onAction(status) {
  if (status === 'liked' && !props.canLike) {
    likeError.value = 'Add a profile picture before liking users.'
    return
  }
  try {
    await axios.post(
      `${API}/relations/${props.id}`,
      { status },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    emit('action', status)
  } finally {
    emit('close')
  }
}

async function onBlock() {
  try {
    await axios.post(
      `${API}/blocked/${props.id}`,
      { status: 'blocked' },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    emit('action', 'blocked')
  } finally {
    emit('close')
  }
}

async function onReport() {
  try {
    await axios.post(
      `${API}/blocked/${props.id}`,
      { status: 'reported' },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    emit('action', 'reported')
  } finally {
    emit('close')
  }
}

onMounted(loadUser)
</script>

<style scoped>
/* Center the v-dialog overlay container so the card is in the middle */
:deep(.v-overlay__content) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.modal-card {
  margin: auto;
}

.flex-grow-1 {
  flex-grow: 1;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 32px;
}

.content-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.actions-container {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}
</style>
