<template>
  <div class="notification-center">
    <v-snackbar
      v-for="note in notifications.list"
      :key="note.id"
      v-model="visible[note.id]"
      :timeout="note.timeout"
      color="info"
      location="bottom left"
      @after-leave="onClose(note.id)"
    >
      <!-- Prefer note.message, else raw.content, else JSON dump -->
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
import { reactive, watch, onMounted } from "vue";
import { notifications } from "../store/notifications";

const visible = reactive({});

// show snackbars for any new id
watch(
  () => notifications.list.map(n => n.id),
  ids => {
    ids.forEach(id => (visible[id] = true));
  }
);


function onClose(id) {
  notifications.markSeen([id]);
  delete visible[id];
}

onMounted(() => {
  notifications.fetch();
  notifications.init();
});
</script>

<style scoped>
.notification-center {
  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: 2000;
}
</style>
