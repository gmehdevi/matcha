<template>
  <v-img v-if="resolvedUrl"
       :src="resolvedUrl"
       :alt="alt"
       v-bind="$attrs" />
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { getImageUrl } from '../utils/getImageUrl.js'

const props = defineProps({
  src: { type: [String, null], default: '' },
  alt: { type: String, default: '' }
})

const resolvedUrl = ref('')
let objectUrl = null

async function resolve() {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = null
  }

  if (!props.src) {
    resolvedUrl.value = ''
    return
  }

  const url = await getImageUrl(props.src)
  resolvedUrl.value = url
  if (url.startsWith('blob:')) {
    objectUrl = url
  }
}

watch(() => props.src, resolve, { immediate: true })

onBeforeUnmount(() => {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
  }
})
</script>
