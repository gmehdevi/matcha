<template>
  <div class="notification-center">
    <v-snackbar
      v-for="note in notifications.list"
      :key="note.id"
      v-model="visible[note.id]"
      :timeout="note.timeout"
      :color="note.type"
      location="bottom left"
      @after-leave="onClose(note.id)"
    >
      {{ note.message }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { reactive, watch, onMounted } from 'vue'
import { notifications } from '../store/notifications'

const visible = reactive({})

// whenever list updates, show all new ones
watch(
  () => notifications.list.map(n => n.id),
  ids => {
    ids.forEach(id => visible[id] = true)
  }
)

// when each snackbar finishes its leave animation, mark it seen
function onClose(id) {
  notifications.markSeen([id])
  delete visible[id]
}

// on mount, fetch first page
onMounted(() => {
  notifications.fetch(1)
})
</script>

<style scoped>
.notification-center {
  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: 2000;
}
</style>
