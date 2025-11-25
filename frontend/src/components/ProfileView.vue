<!-- src/components/ProfileView.vue -->
<template>
  <div class="profile-view-root">
    <v-list two-line>
    <!-- Bio -->
    <v-list-item v-if="user.bio">
      <v-list-item-title>Bio</v-list-item-title>
      <v-list-item-subtitle>{{ user.bio }}</v-list-item-subtitle>
    </v-list-item>

    <!-- First Name -->
    <v-list-item>
      <v-list-item-title>First Name</v-list-item-title>
      <v-list-item-subtitle>{{ user.first_name }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Last Name -->
    <v-list-item>
      <v-list-item-title>Last Name</v-list-item-title>
      <v-list-item-subtitle>{{ user.last_name }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Birthday -->
    <v-list-item v-if="user.birthday">
      <v-list-item-title>Birthday</v-list-item-title>
      <v-list-item-subtitle>{{ formattedBirthday }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Gender -->
    <v-list-item v-if="user.gender">
      <v-list-item-title>Gender</v-list-item-title>
      <v-list-item-subtitle>{{ user.gender }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Preference -->
    <v-list-item v-if="user.preference">
      <v-list-item-title>Preference</v-list-item-title>
      <v-list-item-subtitle>{{ user.preference }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Fame rating -->
    <v-list-item v-if="fameLabel">
      <v-list-item-title>Fame rating</v-list-item-title>
      <v-list-item-subtitle>{{ fameLabel }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Relation status -->
    <v-list-item v-if="relationLabel">
      <v-list-item-title>Relation</v-list-item-title>
      <v-list-item-subtitle>{{ relationLabel }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Interests -->
    <v-list-item v-if="safeInterests.length">
      <v-list-item-title>Interests</v-list-item-title>
      <v-list-item-subtitle>
        <v-chip-group multiple>
          <v-chip v-for="tag in safeInterests" :key="tag">{{ tag }}</v-chip>
        </v-chip-group>
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Profile Picture -->
    <v-list-item v-if="user.profile">
      <v-list-item-title>Profile Picture</v-list-item-title>
      <v-list-item-subtitle>
        <secure-image
          :src="user.profile"
          alt="Profile"
          class="clickable-thumb"
          @click="openLightbox(user.profile)"
        />
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Additional Pictures -->
    <v-list-item v-if="safePictures.length">
      <v-list-item-title>Additional Pictures</v-list-item-title>
      <v-list-item-subtitle>
        <div class="d-flex flex-wrap">
          <secure-image
            v-for="(pic, idx) in safePictures"
            :key="idx"
            :src="pic"
            alt="Pic"
            class="clickable-thumb"
            @click="openLightbox(pic)"
          />
        </div>
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Location -->
    <v-list-item v-if="user.location && user.location.x != null">
      <v-list-item-title>Location</v-list-item-title>
      <v-list-item-subtitle>
        {{ user.location.y.toFixed(4) }}, {{ user.location.x.toFixed(4) }}
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Status -->
    <v-list-item v-if="connectionLabel">
      <v-list-item-title>Status</v-list-item-title>
      <v-list-item-subtitle class="d-flex align-center">
        <v-icon
          size="small"
          class="mr-2"
          :color="statusColor"
        >mdi-circle</v-icon>
        {{ connectionLabel }}
      </v-list-item-subtitle>
    </v-list-item>
    </v-list>

  <!-- Fullscreen lightbox dialog -->
    <v-dialog
      v-model="lightbox"
      fullscreen
      hide-overlay
      transition="dialog-bottom-transition"
    >
      <v-card class="lightbox-card">
        <v-toolbar flat dense>
          <v-btn icon @click="lightbox = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
        <v-card-text class="lightbox-content">
          <secure-image
            :src="currentImage"
            contain
            class="lightbox-image"
          />
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import axios from 'axios'
import SecureImage from '../components/SecureImage.vue'
import socket from '../services/socket'
import { authStore } from '../store/auth'

const props = defineProps({
  user: { type: Object, required: true }
})

const lightbox     = ref(false)
const currentImage = ref('')
const safeInterests = computed(() =>
  Array.isArray(props.user.interests) ? props.user.interests : []
)
const safePictures = computed(() =>
  Array.isArray(props.user.pictures) ? props.user.pictures : []
)

const fameLabel = computed(() => {
  const fr = props.user.fame_rating
  if (fr === null || fr === undefined) return ""
  return Number(fr).toFixed(2)
})

const relationLabel = computed(() => {
  const meToThem = props.user.me_to_them ?? props.user.relation_by_me
  const themToMe = props.user.them_to_me ?? props.user.relation_to_me
  if (!meToThem && !themToMe) return ""
  const parts = []
  if (meToThem) parts.push(`You -> them: ${meToThem}`)
  if (themToMe) parts.push(`Them -> you: ${themToMe}`)
  return parts.join(" | ")
})

function openLightbox(src) {
  currentImage.value = src
  lightbox.value     = true
}

const formattedBirthday = computed(() => {
  const b = props.user.birthday
  if (!b) return ''
  const d = new Date(b)
  return d.toLocaleDateString(undefined, {
    day:   '2-digit',
    month: 'short',
    year:  'numeric'
  })
})

const liveLastConnect = ref(null)
const formattedLastConnect = computed(() => {
  const lc = liveLastConnect.value
  if (!lc) return ''
  const d = new Date(lc)
  return d.toLocaleString(undefined, {
    day:    '2-digit',
    month:  'short',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit'
  })
})

const socketReady = ref(socket.connected)
let poll
onMounted(() => {
  poll = setInterval(() => (socketReady.value = socket.connected), 1000)
})
onBeforeUnmount(() => clearInterval(poll))

const liveOnline = ref(false)
const isOnline = computed(() => socketReady.value && liveOnline.value)

const connectionLabel = computed(() => {
  if (isOnline.value) return "Online now"
  if (formattedLastConnect.value) {
    return `Last seen ${formattedLastConnect.value}`
  }
  return ""
})

const statusColor = computed(() => (isOnline.value ? "success" : "grey"))

let statusPoll

async function refreshStatus() {
  if (!authStore.token || !props.user?.auth_user_id) return
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/users/${props.user.auth_user_id}`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    liveOnline.value = Boolean(data.is_connected)
    liveLastConnect.value = data.last_connect || null
  } catch {
    /* ignore */
  }
}

function updateSocketReady(state) {
  socketReady.value = state
  if (state) refreshStatus()
}

onMounted(() => {
  socketReady.value = socket.connected
  refreshStatus()
  if (!socketReady.value) {
    statusPoll = setInterval(refreshStatus, 10000)
  }
  socket.on('connect', () => updateSocketReady(true))
  socket.on('disconnect', () => updateSocketReady(false))
})

onBeforeUnmount(() => {
  socket.off('connect')
  socket.off('disconnect')
  if (statusPoll) clearInterval(statusPoll)
})
</script>

<style scoped>
.clickable-thumb {
  max-width: 100px;
  max-height: 100px;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s ease-in-out;
}
.clickable-thumb:hover {
  transform: scale(1.05);
}

/* Center the v-dialog overlay */
:deep(.v-overlay__content) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

/* Lightbox styling */
.lightbox-card {
  background: rgba(0, 0, 0, 0.9);
  color: #fff;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.lightbox-content {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0;
}

.lightbox-image {
  max-width: 90vw !important;
  max-height: 90vh !important;
  width: auto     !important;
  height: auto    !important;
}

.profile-view-root {
  max-height: calc(100vh - 160px);
  overflow-y: auto;
  margin: 0 auto;
  max-width: min(760px, 100vw);
  padding: 0 8px 24px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow-x: hidden;
  width: 100%;
  overflow-wrap: break-word;
}

.profile-view-root :deep(.v-list) {
  width: 100%;
}

@media (max-width: 600px) {
  .clickable-thumb { max-width: 80px; max-height: 80px; }
  :deep(.v-list-item-title) { font-size: 0.95rem; }
  :deep(.v-list-item-subtitle) { font-size: 0.9rem; }
}

:deep(.v-list-item) {
  width: 100%;
}

:deep(.v-container),
:deep(.v-card) {
  overflow-x: hidden;
}

:deep(.v-list-item-title),
:deep(.v-list-item-subtitle) {
  word-break: break-word;
  font-size: 0.95rem;
}
</style>
