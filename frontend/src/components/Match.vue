<template>
  <div class="deck-wrapper">
    <div v-if="profiles.length" class="card-container">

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
          <v-img
            :src="currentImage"
            class="profile-img"
            draggable="false"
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
        <v-btn icon @click="() => handleSwipe('unlike')">
          <v-icon size="2em">mdi-close</v-icon>
        </v-btn>

        <v-btn icon @click="handleBlock">
          <v-icon size="2em">mdi-block-helper</v-icon>
        </v-btn>

        <v-btn icon @click="() => handleSwipe('like')">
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
import fakeUsers from '../fakeUsers.json'

const API_BASE = import.meta.env.VITE_API_URL

const profiles = ref([])
const currentIndex = ref(0)
const dragging = ref(false)
const startX = ref(0)
const dragX = ref(0)
const thresholdPercent = 0.2

const current = computed(() => profiles.value[currentIndex.value] || {})
const images = computed(() => {
  const p = current.value
  return p ? [p.profile, ...(p.pictures || [])] : []
})
const currentImage = computed(() =>
  images.value.length
    ? images.value[currentIndex.value % images.value.length]
    : ''
)
const wrapperStyle = computed(() => ({
  transform: `translateX(${dragX.value}px) rotate(${dragX.value / 10}deg)`,
  transition: dragging.value ? 'none' : 'transform 0.3s ease-out'
}))

async function loadRecommended() {
  if (!authStore.token) {
    profiles.value = [...fakeUsers]
  } else {
    try {
      const { data } = await axios.get(
        `${API_BASE}/recommended`,
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      )
      profiles.value = Array.isArray(data) ? data : []
    } catch {
      profiles.value = [...fakeUsers]
    }
  }
  currentIndex.value = 0
  dragX.value = 0
}

async function postRelation(id, status) {
  if (!authStore.token) return
  try {
    await axios.post(
      `${API_BASE}/relations/${id}`,
      { status },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
  } catch {
    console.error('Failed to post relation:', id, status)
  }
}

function onPointerDown(e) {
  dragging.value = true
  startX.value = e.clientX
  e.target.setPointerCapture(e.pointerId)
}
function onPointerMove(e) {
  if (dragging.value) dragX.value = e.clientX - startX.value
}
function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  const w = document.querySelector('.card-wrapper')?.offsetWidth || 1
  if (dragX.value > w * thresholdPercent) handleSwipe('like')
  else if (dragX.value < -w * thresholdPercent) handleSwipe('unlike')
  else dragX.value = 0
}
function prevImage() {
  if (!images.value.length) return
  currentIndex.value =
    (currentIndex.value - 1 + images.value.length) % images.value.length
}
function nextImage() {
  if (!images.value.length) return
  currentIndex.value =
    (currentIndex.value + 1) % images.value.length
}

onKeyStroke('ArrowLeft', () => handleSwipe('unlike'))
onKeyStroke('ArrowRight', () => handleSwipe('like'))

async function handleSwipe(type) {
  if (!profiles.value.length) return
  const u = profiles.value.shift()
  await postRelation(u.id, type === 'like' ? 'liked' : 'unliked')
  dragX.value = 0
  if (!profiles.value.length) {
    await loadRecommended()
  }
}

async function handleBlock() {
  if (!profiles.value.length) return
  const u = profiles.value.shift()

  if (authStore.token) {
    try {
      await axios.post(
        `${API_BASE}/blocked/${u.id}`,
        { status: 'blocked' },
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      )
    } catch (err) {
      console.error('Failed to block user:', err)
    }
  }

  dragX.value = 0
  if (!profiles.value.length) {
    await loadRecommended()
  }
}

watch(profiles, (list) => {
  if (list.length && list[0].id) {
    postRelation(list[0].id, 'viewed')
  }
})

onMounted(loadRecommended)
</script>

<style scoped>
.deck-wrapper {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  z-index: 1000;
  border: 2px solid #ccc;
  border-radius: 8px;
  padding: 1%;
  box-sizing: border-box;
}

.card-container {
  width: 50%;
  max-width: 600px;
  position: relative;
  z-index: 1001;
}

.card-wrapper {
  touch-action: none;
  position: relative;
  z-index: 1002;
}

.match-card {
  width: 100%;
  cursor: grab;
}

.profile-img {
  width: 100%;
  aspect-ratio: 4/3;
  object-fit: cover;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;
}

.no-select {
  user-select: none !important;
  -webkit-user-drag: none !important;
}

.bio-text {
  width: 100%;
  height: 6rem;
  padding: 0.5rem;
  margin: 1% auto 0;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 4px;
  overflow-y: auto;
  word-break: break-word;
  z-index: 1;
}

.bio-text::-webkit-scrollbar {
  width: 6px;
}
.bio-text::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}

.controls {
  width: 100%;
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 2%;
  z-index: 1;
}

.controls .v-btn {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.controls .v-btn:hover {
  background-color: rgba(0, 0, 0, 0.1) !important;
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
  top: 40%;
  transform: translateY(-50%);
  background-color: rgba(255, 255, 255, 0.8);
  z-index: 4;
}

.nav-btn.left {
  left: 0;
}

.nav-btn.right {
  right: 0;
}
</style>
