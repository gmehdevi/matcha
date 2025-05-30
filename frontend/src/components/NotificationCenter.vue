<!-- src/components/NotificationCenter.vue -->
<template>
  <div class="notification-center">
    <v-snackbar
      v-for="(note, idx) in notifications.list"
      :key="note.id"
      v-model="visible[note.id]"
      :timeout="note.timeout"
      color="info"
      location="bottom left"
      :style="{ bottom: `${16 + idx * 72}px` }"
      @after-leave="onClose()"
    >
      <div v-if="note.message">
        {{ note.message }}
      </div>
      <div v-else-if="note.raw && note.raw.content">
        {{ note.raw.content }}
      </div>
      <div v-else>
        {{ JSON.stringify(note.raw) }}
      </div>
    </v-snackbar>
  </div>
</template>

<script setup>
import { reactive, watch, onMounted } from "vue"
import { notifications } from "../store/notifications"

const visible = reactive({})

watch(
  () => notifications.list.map(n => n.id),
  ids => {
    ids.forEach(id => (visible[id] = true))
  }
)

function onClose() {
  const ids = notifications.list.map(n => n.id)
  if (ids.length) {
    notifications.markSeen(ids)
  }
  Object.keys(visible).forEach(id => delete visible[id])
}



onMounted(() => {
  notifications.fetch()
  notifications.init()
})
</script>

<style scoped>
.notification-center {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  pointer-events: none;
  z-index: 2000;
}

.notification-center .v-snackbar {
  /* allow interaction inside */
  pointer-events: auto;
}
</style>
