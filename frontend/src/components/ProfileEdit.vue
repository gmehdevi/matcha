<!-- src/components/ProfileEdit.vue -->
<template>
  <v-form ref="formRef" v-model="localValid">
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

    <!-- Interests -->
    <v-combobox
      v-model="editForm.interests"
      label="Interests"
      multiple
      chips
      deletable-chips
      :rules="[ rules.minTags, rules.maxTags ]"
    />

    <!-- Pictures -->
    <v-text-field
      v-model="editForm.profile"
      label="Profile Picture URL"
    />
    <v-combobox
      v-model="editForm.pictures"
      label="Additional Pictures URLs"
      multiple
      chips
      deletable-chips
    />

    <!-- Location (editable) -->
    <v-text-field
      v-model="locationString"
      label="Location (lng, lat)"
      placeholder="e.g. -122.4194, 37.7749"
    />
    <div>
      <v-btn text small @click="$emit('get-location')">
        Use Browser Location
      </v-btn>
      <v-btn text small @click="$emit('use-ip')">
        Use IP-based Location
      </v-btn>
    </div>
  </v-form>
</template>

<script setup>
import { ref, watch, computed } from 'vue'

const props = defineProps({
  editForm: { type: Object, required: true },
  rules:    { type: Object, required: true },
  genders:  { type: Array,  required: true },
  valid:    { type: Boolean, default: false },
})
const emit = defineEmits(['update:valid', 'get-location', 'use-ip'])

const formRef    = ref(null)
const menu       = ref(false)
const localValid = ref(props.valid)

// keep parent in sync
watch(() => props.valid, v => (localValid.value = v))
watch(localValid,    v => emit('update:valid', v))

// Birthday helpers
const today = computed(() => new Date().toISOString().split('T')[0])
const localDate = ref(props.editForm.birthday || '')
watch(() => props.editForm.birthday, v => {
  localDate.value = v || ''
})
watch(localDate, v => {
  props.editForm.birthday = v
})
const formattedBirthday = computed(() => {
  const b = props.editForm.birthday
  if (!b) return ''
  const d = new Date(b)
  return d.toLocaleDateString(undefined, {
    day:   '2-digit',
    month: 'short',
    year:  'numeric',
  })
})
function onDateSelected() {
  menu.value = false
}

const locationString = computed({
  get() {
    const loc = props.editForm.location
    if (!loc || loc.x == null || loc.y == null) return ''
    return `${loc.x}, ${loc.y}`
  },
  set(value) {
    const parts = value.split(',').map(s => parseFloat(s.trim()))
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      props.editForm.location = { x: parts[0], y: parts[1] }
    } else {
      props.editForm.location = null
    }
  }
})
</script>

<style scoped>
.d-flex > .v-btn {
  margin-right: 8px;
}
.gap-2 {
  gap: 8px;
}
</style>
