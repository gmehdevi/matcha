<template>
  <v-container>
    <v-card class="pa-4" max-width="800" mx-auto>
      <v-card-title>
        <div class="d-flex justify-space-between align-center" style="width:100%">
          <span>My Profile</span>
          <div>
            <v-btn text v-if="!editMode" @click="startEdit">Edit Profile</v-btn>
            <v-btn text color="error" v-if="!editMode" @click="deleteProfile">
              Delete Profile
            </v-btn>
            <v-btn text v-if="editMode" @click="cancelEdit">Cancel</v-btn>
          </div>
        </div>
      </v-card-title>
      <v-divider />

      <v-card-text>
        <ProfileView v-if="!editMode" :user="user" />

        <ProfileEdit
          v-else
          v-model:valid="validEdit"
          :edit-form="editForm"
          :rules="rules"
          :genders="genders"
          @get-location="getLocation"
          @use-ip="useIpLocation"
        />

        <v-alert v-if="editError" type="error" dense>{{ editError }}</v-alert>
        <v-alert v-if="editSuccess" type="success" dense>{{ editSuccess }}</v-alert>
      </v-card-text>

      <v-card-actions v-if="editMode">
        <v-btn color="primary" @click="saveEdit" :disabled="!validEdit">
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { authStore } from '../store/auth'

import ProfileView from '../components/ProfileView.vue'
import ProfileEdit from '../components/ProfileEdit.vue'

const router = useRouter()

function normalizeLocation(loc) {
  if (!loc) return ''
  if (typeof loc === 'string') return loc
  if (
    typeof loc === 'object' &&
    loc.x !== undefined &&
    loc.y !== undefined
  ) {
    return `(${loc.x},${loc.y})`
  }
  return ''
}

// Reactive state
const user = reactive({
  email: '',
  first_name: '',
  last_name: '',
  gender: '',
  preference: '',
  interests: [],
  profile: '',
  pictures: [],
  location: '',
  last_connect: ''
})

const editMode   = ref(false)
const validEdit  = ref(false)
const editForm   = reactive({
  firstName:  '',
  lastName:   '',
  gender:     '',
  preference: '',
  interests:  [],
  profile:    '',
  pictures:   [],
  location:   ''
})
const editError   = ref('')
const editSuccess = ref('')

const rules   = { required: v => !!v || 'Required' }
const genders = ['Male', 'Female', 'Other']

onMounted(async () => {
  if (!authStore.token) return
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )

    let loc = ''
    if (data.location) {
      if (
        typeof data.location === 'object' &&
        data.location.x !== undefined &&
        data.location.y !== undefined
      ) {
        loc = `(${data.location.x},${data.location.y})`
      } else {
        loc = data.location
      }
    }

    Object.assign(user, {
      email:        data.email,
      first_name:   data.first_name,
      last_name:    data.last_name,
      gender:       data.gender || '',
      preference:   data.preference || '',
      interests:    Array.isArray(data.interests) ? data.interests : [],
      profile:      data.profile || '',
      pictures:     Array.isArray(data.pictures) ? data.pictures : [],
      location:     loc,
      last_connect: data.last_connect,
    })
  } catch (err) {
    console.error('Failed to fetch profile', err)
  }
})

function startEdit() {
  Object.assign(editForm, {
    firstName:  user.first_name,
    lastName:   user.last_name,
    gender:     user.gender,
    preference: user.preference,
    interests:  [...user.interests],
    profile:    user.profile,
    pictures:   [...user.pictures],
    location:   user.location,
  })
  editError.value   = ''
  editSuccess.value = ''
  validEdit.value   = false
  editMode.value    = true
}

function cancelEdit() {
  editMode.value = false
}

function getLocation() {
  editError.value = ''
  if (!navigator.geolocation) {
    editError.value = 'Geolocation not supported'
    return
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude } = pos.coords
      editForm.location = `(${longitude},${latitude})`
    },
    err => {
      editError.value = `Error: ${err.message}`
    }
  )
}

async function useIpLocation() {
  editError.value = ''
  try {
    const { data } = await axios.get('https://ipapi.co/json/')
    const { latitude, longitude } = data
    editForm.location = `(${longitude},${latitude})`
  } catch (err) {
    console.error('IP-based lookup failed', err)
    editError.value = 'Could not detect location via IP'
  }
}

async function saveEdit() {
  if (!validEdit.value) return

  try {
    editError.value   = ''
    editSuccess.value = ''
    const payload = {
      firstName:  editForm.firstName,
      lastName:   editForm.lastName,
      gender:     editForm.gender,
      preference: editForm.preference,
      interests:  editForm.interests,
      profile:    editForm.profile,
      pictures:   editForm.pictures,
      location:   editForm.location?.trim() ? editForm.location : null,
    }
    const { data } = await axios.put(
      `${import.meta.env.VITE_API_URL}/users/me`,
      payload,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )

    data.location = normalizeLocation(data.location)

    Object.assign(user, data)
    editSuccess.value = 'Profile updated successfully.'
    editMode.value    = false
  } catch (err) {
    editError.value = err.response?.data?.message || 'Failed to save changes.'
  }
}

async function deleteProfile() {
  if (
    !window.confirm(
      'Are you sure you want to delete your profile? This action cannot be undone.'
    )
  )
    return

  try {
    await axios.delete(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    authStore.removeToken()
    router.push({ name: 'Register' })
  } catch (err) {
    console.error('Failed to delete profile', err)
  }
}
</script>

<style scoped>
.v-btn {
  margin-top: 8px;
}
</style>
