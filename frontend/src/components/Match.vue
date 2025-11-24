<template>
  <div class="deck-wrapper">
    <v-alert
      v-if="errorMessage"
      type="error"
      density="compact"
      class="error-banner"
    >
      {{ errorMessage }}
    </v-alert>

    <div v-if="current" class="card-container">

      <div
        class="card-wrapper"
        :style="wrapperStyle"
        @pointerdown.capture="onPointerDown"
        @pointermove.capture="onPointerMove"
        @pointerup.capture="onPointerUp"
        @pointercancel.capture="onPointerUp"
      >
        <div class="nav-overlay">
          <v-btn icon small class="nav-btn left" @click.stop="prevImage">
            <v-icon>mdi-chevron-left</v-icon>
          </v-btn>
          <v-btn icon small class="nav-btn right" @click.stop="nextImage">
            <v-icon>mdi-chevron-right</v-icon>
          </v-btn>
        </div>

        <v-card class="match-card no-pointer">
          <secure-image
            :src="currentImage"
            class="profile-img"
            draggable="false"
            @load="onImageLoad"
          />
          <v-card-title class="no-select">
            {{ current.first_name }} {{ current.last_name }}
          </v-card-title>
          <v-card-subtitle class="no-select">
            {{ current.gender }} seeking {{ current.preference }}
          </v-card-subtitle>
          <v-chip-group multiple class="pa-2">
            <v-chip
              v-for="tag in current.interests"
              :key="tag"
              small
              class="no-select"
            >
              {{ tag }}
            </v-chip>
          </v-chip-group>
        </v-card>
      </div>

      <!-- bio -->
      <div class="bio-text no-select" v-if="current.bio">
        {{ current.bio }}
      </div>

      <!-- controls: unlike, block, like -->
      <div class="controls">
        <v-btn icon @click="() => handleSwipe('unliked')">
          <v-icon size="2em">mdi-close</v-icon>
        </v-btn>

        <v-btn icon @click="handleBlock">
          <v-icon size="2em">mdi-block-helper</v-icon>
        </v-btn>

        <v-btn icon @click="() => handleSwipe('liked')">
          <v-icon size="2em">mdi-heart</v-icon>
        </v-btn>
      </div>
    </div>

    <div v-else class="no-more no-select">No more profiles 😔</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { onKeyStroke } from '@vueuse/core'
import axios from 'axios'
import { authStore } from '../store/auth'
import SecureImage from './SecureImage.vue'

const API_BASE        = import.meta.env.VITE_API_URL
const refillThreshold = 2

// profiles buffer & pagination
const profiles = ref([])
const page     = ref(1)
const errorMessage = ref('')
const currentUser  = ref(null)

// track which profiles we've already marked viewed
const viewedProfiles = new Set()

// which image index in current profile
const imageIndex = ref(0)

// swipe/drag state
const dragging         = ref(false)
const startX           = ref(0)
const dragX            = ref(0)
const thresholdPercent = 0.2

// current profile & its images
const current = computed(() => profiles.value[0] || null)
const images  = computed(() => current.value
  ? [current.value.profile, ...(current.value.pictures || [])]
  : []
)
const currentImage = computed(() =>
  images.value.length
    ? images.value[imageIndex.value]
    : ''
)

// card transform style
const wrapperStyle = computed(() => ({
  transform: `translateX(${dragX.value}px) rotate(${dragX.value / 10}deg)`,
  transition: dragging.value ? 'none' : 'transform 0.3s ease-out'
}))

// pointer events
function onPointerDown(e) {
  dragging.value = true
  startX.value   = e.clientX
  e.target.setPointerCapture(e.pointerId)
}
function onPointerMove(e) {
  if (!dragging.value) return
  dragX.value = e.clientX - startX.value
}
function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  const w = document.querySelector('.card-wrapper')?.offsetWidth || 1
  if (dragX.value >  w * thresholdPercent)     handleSwipe('liked')
  else if (dragX.value < -w * thresholdPercent) handleSwipe('unliked')
  else dragX.value = 0
}

// image navigation
function prevImage() {
  if (!images.value.length) return
  imageIndex.value =
    (imageIndex.value - 1 + images.value.length) % images.value.length
}
function nextImage() {
  if (!images.value.length) return
  imageIndex.value =
    (imageIndex.value + 1) % images.value.length
}

// keyboard shortcuts
onKeyStroke('ArrowLeft',  () => handleSwipe('unliked'))
onKeyStroke('ArrowRight', () => handleSwipe('liked'))

// post relation to server
async function postRelation(userId, status) {
  if (!authStore.token) return
  try {
    await axios.post(
      `${API_BASE}/relations/${userId}`,
      { status },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    errorMessage.value = ''
    return true
  } catch {
    errorMessage.value = 'Could not update relation. Please try again.'
    return false
  }
}

// mark viewed when image has actually loaded/shown
function onImageLoad() {
  const profile = current.value
  if (
    profile &&
    profile.auth_user_id &&
    !viewedProfiles.has(profile.auth_user_id)
  ) {
    viewedProfiles.add(profile.auth_user_id)
    postRelation(profile.auth_user_id, 'viewed')
  }
}

// swipe handler
async function handleSwipe(status) {
  if (!current.value) return
  const dbId = current.value.auth_user_id
  if (
    status === 'liked' &&
    (!currentUser.value || !currentUser.value.profile)
  ) {
    errorMessage.value = 'Add a profile picture before liking users.'
    return
  }
  await postRelation(dbId, status)
  profiles.value.shift()
  imageIndex.value = 0
  dragX.value       = 0
}

// block handler
async function handleBlock() {
  if (!current.value) return
  const dbId = current.value.auth_user_id
  try {
    await axios.post(
      `${API_BASE}/blocked/${dbId}`,
      { status: 'blocked' },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    errorMessage.value = ''
  } catch {
    errorMessage.value = 'Could not block user. Please try again.'
  }
  profiles.value.shift()
  imageIndex.value = 0
  dragX.value       = 0
}

// fetch a page of recommended profiles
async function loadProfiles() {
  if (!authStore.token) return
  errorMessage.value = ''

  let user_gender = ''
  let user_pref   = ''

  // set user gender and preference
  const user = await axios
    .get(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    .then(res => res.data)
    .catch(() => null)

  if (user) {
    currentUser.value = user
    user_gender = user.gender
    user_pref   = user.preference
  }

  try {
    const { data } = await axios.get(`${API_BASE}/users`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: {
        genderPref:   user_gender,
        genderIdent:  user_pref,
        relationByMe: 'undecided',
        sortBy:       'matchScore',
        order:        'desc',
        page:         page.value
      }
    })
    // advance to next page regardless of result
    page.value += 1

    if (Array.isArray(data) && data.length) {
      data.forEach(u => {
        if (u.auth_user_id == null && u.id != null) {
          u.auth_user_id = u.id
        }
      })
      profiles.value.push(...data)
    }
  } catch {
    errorMessage.value = 'Could not load more profiles right now.'
  }
}

// when buffer runs low, fetch more
watch(
  () => profiles.value.length,
  len => {
    if (len <= refillThreshold) {
      loadProfiles()
    }
  }
)

// initial load
onMounted(loadProfiles)
</script>

<style scoped>
.deck-wrapper {
  position: absolute;
  top: 72px;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 1000;
  border: 2px solid #ccc;
  border-radius: 8px;
  padding: clamp(6px, 2vw, 14px);
  box-sizing: border-box;
}

.card-container {
  width: min(92vw, 720px);
  max-height: calc(100vh - 120px);
  min-height: calc(100vh - 180px);
  position: relative;
  z-index: 1001;
  padding: clamp(6px, 2vw, 14px);
  padding-bottom: clamp(16px, 4vw, 28px);
  display: flex;
  flex-direction: column;
  gap: clamp(6px, 2vw, 12px);
  box-sizing: border-box;
}

.card-wrapper {
  touch-action: none;
  position: relative;
  z-index: 1002;
}

.match-card {
  width: 100%;
  cursor: grab;
  border-radius: 12px;
  height: calc(100% - 140px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.match-card :deep(.v-card-title),
.match-card :deep(.v-card-subtitle) {
  font-size: clamp(14px, 2.5vw, 20px);
}

.profile-img {
  width: 100%;
  aspect-ratio: 4/3;
  object-fit: cover;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;
  border-radius: 12px 12px 0 0;
  flex: 0 0 auto;
}

.bio-text {
  width: 100%;
  max-height: 22vh;
  min-height: 96px;
  padding: clamp(6px, 2vw, 12px);
  margin: clamp(6px, 2vw, 12px) auto 0;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 8px;
  overflow-y: auto;
  word-break: break-word;
  font-size: clamp(12px, 2.3vw, 16px);
  line-height: 1.4;
  overflow: auto;
}

.bio-text::-webkit-scrollbar { width: 6px; }
.bio-text::-webkit-scrollbar-thumb { background-color: rgba(0, 0, 0, 0.2); border-radius: 3px; }

.controls {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 2%;
  padding: 8px;
  z-index: 1;
}

.controls .v-btn {
  width: clamp(48px, 12vw, 72px);
  height: clamp(48px, 12vw, 72px);
  align-items: center;
  justify-content: center;
  padding: 0;
  display: inline-flex !important;
}

.controls .v-btn .v-icon {
  font-size: clamp(18px, 4.5vw, 26px);
  line-height: 1;
  vertical-align: middle;
}

.nav-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

.nav-btn {
  pointer-events: auto;
  position: absolute;
  top: 45%;
  transform: translateY(-50%);
  background-color: rgba(255, 255, 255, 0.8);
  z-index: 4;
}

.nav-btn.left { left: 0; }
.nav-btn.right { right: 0; }

.error-banner {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1200;
  width: 80%;
}

@media (max-width: 600px) {
  .deck-wrapper { top: 64px; padding: 10px; }
  .card-container { width: 100vw; padding: 10px; max-height: calc(100vh - 130px); }
  .controls { gap: 12px; }
}

@media (max-height: 700px) {
  .deck-wrapper { top: 60px; }
  .card-container { max-height: calc(100vh - 120px); }
  .bio-text { max-height: 18vh; }
}
</style>
