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
        <v-card class="match-card no-pointer">
          <v-img :src="profiles[0].profile" height="250px" />
          <v-card-title>
            {{ profiles[0].first_name }} {{ profiles[0].last_name }}
          </v-card-title>
          <v-card-subtitle>
            {{ profiles[0].gender }} seeking {{ profiles[0].preference }}
          </v-card-subtitle>
          <v-chip-group multiple class="pa-2">
            <v-chip
              v-for="tag in profiles[0].interests"
              :key="tag"
              small
            >
              {{ tag }}
            </v-chip>
          </v-chip-group>
        </v-card>
      </div>

      <div class="controls">
        <v-btn icon @click="swipe('left')">
          <v-icon size="36">mdi-close</v-icon>
        </v-btn>
        <v-btn icon @click="swipe('right')">
          <v-icon size="36">mdi-heart</v-icon>
        </v-btn>
      </div>
    </div>
    <div v-else class="no-more">No more profiles 😔</div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onKeyStroke } from '@vueuse/core'
import fakeUsers from '../fakeUsers.json'

const profiles = ref([])

onMounted(() => {
  profiles.value = [...fakeUsers]
})

function swipe(direction) {
  if (!profiles.value.length) return
  profiles.value.shift()
  resetDrag()
}

onKeyStroke('ArrowLeft', () => swipe('left'))
onKeyStroke('ArrowRight', () => swipe('right'))

const dragging = ref(false)
const startX = ref(0)
const dragX = ref(0)
const threshold = 100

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
  if (dragX.value > threshold) {
    swipe('right')
  } else if (dragX.value < -threshold) {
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
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80vh;
  width: 100vw;
  overflow: hidden;
}
.card-container {
  position: relative;
}
.card-wrapper {
  touch-action: none;
}
.no-pointer {
  pointer-events: none;
}
.match-card {
  width: 300px;
  cursor: grab;
}
.controls {
  display: flex;
  justify-content: space-between;
  margin-top: 1rem;
}
.no-more {
  font-size: 1.2rem;
  color: #666;
}
.card-wrapper {
  will-change: transform;
}
</style>
