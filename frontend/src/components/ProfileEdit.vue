<template>
  <v-form ref="formRef" v-model="localValid">
    <v-textarea
      v-model="editForm.bio"
      label="Bio"
      rows="3"
      counter="500"
      hint="Tell others about yourself"
      persistent-hint
      :rules="[ rules.maxLen(500) ]"
    />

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

    <v-combobox
      v-model="editForm.interests"
      label="Interests"
      multiple
      chips
      deletable-chips
      :rules="[ rules.minTags, rules.maxTags ]"
    />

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

    <v-text-field
      v-model="editForm.location"
      label="Location"
      readonly
      placeholder="(lon,lat)"
    />
    <div class="d-flex gap-2">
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
import { ref, watch } from 'vue'

const props = defineProps({
  editForm: { type: Object, required: true },
  rules:    { type: Object, required: true },
  genders:  { type: Array,  required: true },
  valid:    { type: Boolean, default: false },
})

const emit = defineEmits(['update:valid', 'get-location', 'use-ip'])

const localValid = ref(props.valid)
watch(() => props.valid, v => (localValid.value = v))
watch(localValid, v => emit('update:valid', v))
</script>

<style scoped>
.d-flex > .v-btn {
  margin-right: 8px;
}
</style>
