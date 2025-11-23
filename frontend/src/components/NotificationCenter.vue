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
      @after-leave="onClose(note.id)"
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
import { reactive, watch, onMounted, onUnmounted } from "vue"
import { notifications } from "../store/notifications"

const visible = reactive({})

// whenever the list of notification IDs changes, show the new ones
watch(
  () => notifications.list.map(n => n.id),
  ids => {
    ids.forEach(id => {
      // if it's a new notification, open its snackbar
      if (!(id in visible)) {
        visible[id] = true
      }
    })
  }
)

function onClose(id) {
  if (!id) return

  // mark only this notification as seen
  notifications.markSeen([id])

  // remove its visibility entry
  delete visible[id]
}

onMounted(() => {
  // init will ensure socket, fetch initial list,
  // and register its 'new_message' listener
  notifications.init()
})

onUnmounted(() => {
  // clean up the notifications listener on logout / unmount
  notifications.destroy()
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
