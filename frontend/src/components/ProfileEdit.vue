<!-- File: ProfileEdit.vue -->
<template>
  <v-form ref="formRef" v-model="localValid" class="profile-edit-form">
    <v-alert
      v-if="uploadError"
      type="error"
      density="compact"
      class="mb-4"
    >
      {{ uploadError }}
    </v-alert>

    <!-- Bio -->
    <v-textarea
      v-model="editForm.bio"
      label="Bio"
      rows="3"
      counter="500"
      hint="Tell others about yourself"
      persistent-hint
      :rules="[ rules.maxLen(500) ]"
    />

    <!-- First & Last Name -->
    <v-text-field
      v-model="editForm.firstName"
      label="First Name"
      :rules="[ rules.required, rules.minLen ]"
    />
    <v-text-field
      v-model="editForm.lastName"
      label="Last Name"
      :rules="[ rules.required, rules.minLen ]"
    />

    <!-- Birthday Picker -->
    <v-menu
      v-model="menu"
      :close-on-content-click="false"
      transition="scale-transition"
      offset-y
    >
      <template #activator="{ props: menuProps }">
    <v-text-field
      v-bind="menuProps"
      label="Birthday"
      readonly
      :model-value="formattedBirthday"
      @click="menu = true"
    />
      </template>
      <v-date-picker
        v-model="localDate"
        :max="today"
        @update:modelValue="onDateSelected"
      />
    </v-menu>

    <!-- Gender & Preference -->
    <v-select
      v-model="editForm.gender"
      :items="genders"
      label="Gender"
    />
    <v-select
      v-model="editForm.preference"
      :items="genders"
      label="Preference"
    />

    <!-- Interests (with hashtags) -->
    <v-combobox
      v-model="hashedInterests"
      :items="mergedTags"
      label="Interests"
      multiple
      chips
      deletable-chips
      :rules="[ rules.minTags, rules.maxTags ]"
    />

    <!-- Profile Picture (URL or Upload) -->
    <v-text-field
      v-model="editForm.profile"
      label="Profile Picture URL or Upload"
      placeholder="https://… or click the paperclip icon"
      dense
      clearable
      append-inner-icon="mdi-attachment"
      @click:append-inner="triggerProfileUpload"
    />
    <input
      ref="profileFileInput"
      type="file"
      accept="image/*"
      class="d-none"
      @change="onProfileFileSelected"
    />

    <!-- Additional Pictures (URLs or Upload) -->
    <v-combobox
      v-model="editForm.pictures"
      label="Additional Pictures (URLs or Upload)"
      multiple
      chips
      deletable-chips
      placeholder="Add URLs or click the paperclip icon"
      :rules="[ rules.maxTags ]"
      dense
      clearable
      append-inner-icon="mdi-attachment"
      @click:append-inner="triggerAdditionalUpload"
    />
    <input
      ref="additionalFileInput"
      type="file"
      accept="image/*"
      multiple
      class="d-none"
      @change="onAdditionalFilesSelected"
    />
    <!-- Location (editable) -->
    <v-text-field
      v-model="locationString"
      label="Location (lng, lat)"
      placeholder="e.g. -122.4194, 37.7749"
    />
    <div class="location-actions gap-2">
      <v-btn text small @click="$emit('get-location')">Use Browser Location</v-btn>
      <v-btn text small @click="$emit('use-ip')">Use IP-based Location</v-btn>
    </div>
  </v-form>
</template>

<script setup>
import axios from 'axios'
import { ref, watch, computed, onMounted } from 'vue'
import { authStore } from '../store/auth'
import { useTags } from '../composables/useTags'

const props = defineProps({
  editForm: { type: Object, required: true },
  rules:    { type: Object, required: true },
  genders:  { type: Array,  required: true },
  valid:    { type: Boolean, default: false },
})
const emit = defineEmits(['update:valid', 'get-location', 'use-ip'])

const formRef     = ref(null)
const menu        = ref(false)
const localValid  = ref(props.valid)
const uploadError = ref('')
const { tags: tagSuggestions, loadTags } = useTags()
const mergedTags = computed(() => {
  const existing = Array.isArray(props.editForm.interests) ? props.editForm.interests : []
  const all = [...(tagSuggestions.value || []), ...existing]
  const normalized = all.map(t => (t.startsWith('#') ? t : `#${t}`))
  return Array.from(new Set(normalized))
})
watch(() => props.valid, v => (localValid.value = v))
watch(localValid,    v => emit('update:valid', v))

// Birthday helpers
const today = computed(() => new Date().toISOString().split('T')[0])
function toIsoDateString(value) {
  if (!value) return ''
  if (value instanceof Date) {
    return value.toISOString().split('T')[0]
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return ''
    const isoMatch = /^\d{4}-\d{2}-\d{2}$/
    if (isoMatch.test(trimmed)) return trimmed
    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0]
    }
  }
  return ''
}

const localDate = ref(toIsoDateString(props.editForm.birthday))
watch(
  () => props.editForm.birthday,
  v => {
    const iso = toIsoDateString(v)
    if (iso !== localDate.value) {
      localDate.value = iso
    }
  },
)
watch(localDate, v => {
  const iso = toIsoDateString(v)
  if (iso !== (props.editForm.birthday || '')) {
    props.editForm.birthday = iso
  }
})
const formattedBirthday = computed(() => {
  const b = props.editForm.birthday
  if (!b) return ''
  const d = new Date(b)
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
})
function onDateSelected() { menu.value = false }

// Interests with hashtag normalization
const hashedInterests = computed({
  get() {
    return props.editForm.interests || []
  },
  set(vals) {
    // Ensure each tag starts with '#'
    props.editForm.interests = vals.map(v => {
      const raw = v.trim()
      return raw.startsWith('#') ? raw : `#${raw}`
    })
  }
})

// File input refs
const profileFileInput    = ref(null)
const additionalFileInput = ref(null)

function triggerProfileUpload() {
  profileFileInput.value?.click()
}
function triggerAdditionalUpload() {
  additionalFileInput.value?.click()
}

// Base URL for API (should include /api prefix if used)
const uploadBaseUrl = import.meta.env.VITE_API_URL

// Default to IP-based location on mount for better UX
onMounted(() => {
  if (!props.editForm.location || props.editForm.location.x == null || props.editForm.location.y == null) {
    emit('use-ip')
  }
  loadTags()
})

// Upload handlers 
async function onProfileFileSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploadError.value = ''
  const formData = new FormData()
  formData.append('file', file)
  try {
    const { data } = await axios.post(
      `${uploadBaseUrl}/upload`, formData,
      { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${authStore.token}` } }
    )
    props.editForm.profile = `${uploadBaseUrl}/upload/${data.filename}`
  } catch {
    uploadError.value = 'Upload failed. Please try again.'
  }
  e.target.value = ''
}

async function onAdditionalFilesSelected(e) {
  const files = Array.from(e.target.files || [])
  if (!files.length) return
  uploadError.value = ''
  const uploaded = []
  for (const file of files) {
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data } = await axios.post(
        `${uploadBaseUrl}/upload`, formData,
        { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${authStore.token}` } }
      )
      uploaded.push(`${uploadBaseUrl}/upload/${data.filename}`)
    } catch {
      uploadError.value = 'One or more uploads failed. Please retry.'
    }
  }
  props.editForm.pictures = [...(props.editForm.pictures||[]), ...uploaded]
  e.target.value = ''
}

// Location helper
const locationString = computed({
  get() {
    const loc = props.editForm.location
    return loc?.x != null && loc?.y != null ? `${loc.x}, ${loc.y}` : ''
  },
  set(value) {
    const [x, y] = value.split(',').map(s => parseFloat(s.trim()))
    props.editForm.location = (!isNaN(x) && !isNaN(y)) ? { x, y } : null
  }
})
</script>

<style scoped>
.profile-edit-form { display: flex; flex-direction: column; gap: 10px; }
.d-flex > .v-btn { margin-right: 8px }
.gap-2 { gap: 8px }
.d-none { display: none }
.location-actions { display: flex; flex-wrap: wrap; }

@media (max-width: 600px) {
  .profile-edit-form :deep(.v-input__control) { font-size: 0.95rem; }
  .profile-edit-form :deep(.v-field__input) { font-size: 0.95rem; }
  .location-actions { gap: 6px; }
}
</style>
