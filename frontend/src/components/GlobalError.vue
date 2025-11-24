<template>
  <v-snackbar
    v-model="visible"
    color="error"
    timeout="4000"
    location="top"
    multi-line
  >
    {{ message }}
    <template #actions>
      <v-btn text @click="dismiss">Dismiss</v-btn>
    </template>
  </v-snackbar>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { errorStore } from '../store/errors'

const visible = ref(false)
const message = computed(() => errorStore.message || 'Something went wrong')

watch(
  () => errorStore.message,
  (val) => {
    visible.value = !!val
  }
)

function dismiss() {
  errorStore.clear()
  visible.value = false
}
</script>
