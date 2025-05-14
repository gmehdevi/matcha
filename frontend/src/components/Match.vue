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
            {{ profiles[0].first_name }} {{ profiles[0].last_name }}
          </v-card-title>
          <v-card-subtitle class="no-select">
            {{ profiles[0].gender }} seeking {{ profiles[0].preference }}
          </v-card-subtitle>
          <v-chip-group multiple class="pa-2">
            <v-chip
              v-for="tag in profiles[0].interests"
              :key="tag"
              small
              class="no-select"
            >
              {{ tag }}
            </v-chip>
          </v-chip-group>
        </v-card>
      </div>

      <div class="bio-text no-select" v-if="profiles[0].bio">
        {{ profiles[0].bio }}
      </div>

      <div class="controls">
        <v-btn icon @click="swipe('left')">
          <v-icon size="2em">mdi-close</v-icon>
        </v-btn>
        <v-btn icon @click="swipe('right')">
          <v-icon size="2em">mdi-heart</v-icon>
        </v-btn>
      </div>
    </div>

    <div v-else class="no-more no-select">No more profiles 😔</div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onKeyStroke } from '@vueuse/core'
import axios from 'axios'
import { authStore } from '../store/auth'
import fakeUsers from '../fakeUsers.json'

const profiles = ref([])

const currentImageIndex = ref(0)
const images = computed(() => {
  const p = profiles.value[0]
  return p ? [p.profile, ...p.pictures] : []
})
const currentImage = computed(() =>
  images.value[currentImageIndex.value] || ''
)

function prevImage() {
  const len = images.value.length
  if (!len) return
  currentImageIndex.value = (currentImageIndex.value - 1 + len) % len
}
function nextImage() {
  const len = images.value.length
  if (!len) return
  currentImageIndex.value = (currentImageIndex.value + 1) % len
}

onMounted(async () => {
  if (!authStore.token) {
    profiles.value = [...fakeUsers]
    return
  }
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/users`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    profiles.value = Array.isArray(data) ? data : [data]
  } catch {
    profiles.value = [...fakeUsers]
  }
})

function swipe(direction) {
  if (!profiles.value.length) return
  profiles.value.shift()
  currentImageIndex.value = 0
  resetDrag()
}

onKeyStroke('ArrowLeft', () => swipe('left'))
onKeyStroke('ArrowRight', () => swipe('right'))

const dragging = ref(false)
const startX = ref(0)
const dragX = ref(0)
const thresholdPercent = 0.2

function onPointerDown(e) {
  dragging.value = true
  startX.value = e.clientX
  e.target.setPointerCapture(e.pointerId)
}

function onPointerMove(e) {
  if (!dragging.value) return
  dragX.value = e.clientX - startX.value
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  const card = document.querySelector('.card-wrapper')
  const w = card?.getBoundingClientRect().width || 1
  if (dragX.value > w * thresholdPercent) {
    swipe('right')
  } else if (dragX.value < -w * thresholdPercent) {
    swipe('left')
  } else {
    resetDrag()
  }
}

function resetDrag() {
  dragX.value = 0
}

const wrapperStyle = computed(() => ({
  transform: `translateX(${dragX.value}px) rotate(${dragX.value / 10}deg)`,
  transition: dragging.value ? 'none' : 'transform 0.3s ease-out'
}))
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
  aspect-ratio: 4 / 3;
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
  background: rgba(255,255,255,0.8);
  border-radius: 4px;
  overflow-y: auto;
  white-space: normal;
  word-break: break-word;
  z-index: 1;
}

.bio-text::-webkit-scrollbar {
  width: 6px;
}
.bio-text::-webkit-scrollbar-thumb {
  background-color: rgba(0,0,0,0.2);
  border-radius: 3px;
}

.controls {
  width: 100%;
  display: flex;
  justify-content: space-between;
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
  background-color: rgba(255,255,255,0.8);
  z-index: 4;
}

.nav-btn.left {
  left: 0%;
}

.nav-btn.right {
  right: 0%;
}
</style>
