<!-- src/views/Profile.vue -->
<template>
  <v-container fluid class="pa-0 profile-container">
    <div class="profile-wrapper">
      <!-- PROFILE CARD -->
      <v-card class="pa-4">
        <v-card-title>
          <div>
            <span>My Profile</span>
            <div class="action-buttons">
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
          <!-- display mode -->
          <ProfileView 
            v-if="!editMode" 
            :user="user" 
          />

          <!-- edit mode -->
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

      <!-- CREDENTIALS CARD -->
      <v-card class="pa-4 mt-6" max-width="800">
        <v-card-title>Account Credentials</v-card-title>
        <v-divider />
        <v-card-text>
          <CredentialsForm />
        </v-card-text>
      </v-card>
    </div>
  </v-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { authStore } from '../store/auth'

import ProfileView from '../components/ProfileView.vue'
import ProfileEdit from '../components/ProfileEdit.vue'
import CredentialsForm from '../components/CredentialsForm.vue'

const router = useRouter()

// Helper: normalize incoming data.location into { x: number, y: number }
function normalizeLocation(loc) {
  if (!loc) return { x: null, y: null }
  if (typeof loc === 'object' && 'x' in loc && 'y' in loc) {
    return { x: Number(loc.x), y: Number(loc.y) }
  }
  const str = String(loc).replace(/[()]/g, '')
  const [x, y] = str.split(',').map(s => parseFloat(s.trim()))
  if (!isNaN(x) && !isNaN(y)) return { x, y }
  return { x: null, y: null }
}

// reactive user data
const user = reactive({
  email:         '',
  bio:           '',
  first_name:    '',
  last_name:     '',
  gender:        '',
  preference:    '',
  interests:     [],
  profile:       '',
  pictures:      [],
  location:      { x: null, y: null },
  birthday:      '',
  last_connect:  ''          // <-- added field
})

const editMode   = ref(false)
const validEdit  = ref(false)
const editForm   = reactive({
  bio:         '',
  firstName:   '',
  lastName:    '',
  gender:      '',
  preference:  '',
  interests:   [],
  profile:     '',
  pictures:    [],
  location:    { x: null, y: null },
  birthday:    ''
})
const editError   = ref('')
const editSuccess = ref('')

// validation rules
const rules = {
  required: v => !!v || 'Required',
  email:    v => /.+@.+\..+/.test(v) || 'E-mail must be valid',
  minLen:   v => v.length >= 3 || 'At least 3 characters',
  maxLen:   max => v => (v?.length ?? 0) <= max || `At most ${max} chars`,
  minTags:  v => v.length >= 1 || 'At least one tag',
  maxTags:  v => v.length <= 10 || 'No more than 10 tags',
  birthday: v => {
    if (!v) return true
    const today = new Date()
    const bd = new Date(v)
    let age = today.getFullYear() - bd.getFullYear()
    const m = today.getMonth() - bd.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--
    return age >= 18 || 'You must be at least 18 years old'
  }
}
const genders = ['male','female','other']

// load profile on mount
onMounted(async () => {
  if (!authStore.token) return
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    if (data.mustVerify) {
      router.push({ name: 'Verify' });
      return ;
    }
    Object.assign(user, {
      email:        data.email,
      bio:          data.bio        || '',
      first_name:   data.first_name,
      last_name:    data.last_name,
      gender:       data.gender     || '',
      preference:   data.preference || '',
      interests:    Array.isArray(data.interests) ? data.interests : [],
      profile:      data.profile    || '',
      pictures:     Array.isArray(data.pictures) ? data.pictures : [],
      location:     normalizeLocation(data.location),
      birthday:     data.birthday   || '',
      last_connect: data.last_connect || ''    // <-- assign last_connect
    })
  } catch (err) {
    console.error('Failed to fetch profile', err)
  }
})

// edit-mode toggles
function startEdit() {
  Object.assign(editForm, {
    bio:         user.bio,
    firstName:   user.first_name,
    lastName:    user.last_name,
    gender:      user.gender,
    preference:  user.preference,
    interests:   [...user.interests],
    profile:     user.profile,
    pictures:    [...user.pictures],
    location:    { ...user.location },
    birthday:    user.birthday
  })
  editError.value   = ''
  editSuccess.value = ''
  validEdit.value   = false
  editMode.value    = true
}
function cancelEdit() {
  editMode.value = false
}

// geolocation
function getLocation() {
  editError.value = ''
  if (!navigator.geolocation) {
    editError.value = 'Geolocation not supported'
    return
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      editForm.location = {
        x: pos.coords.longitude,
        y: pos.coords.latitude
      }
    },
    err => {
      editError.value = `Error: ${err.message}`
    }
  )
}

// IP-based location
async function useIpLocation() {
  editError.value = ''
  try {
    const { data } = await axios.get('https://ipapi.co/json/')
    editForm.location = {
      x: data.longitude,
      y: data.latitude
    }
  } catch {
    editError.value = 'Could not detect location via IP'
  }
}

// save changes
async function saveEdit() {
  if (!validEdit.value) return
  try {
    editError.value   = ''
    editSuccess.value = ''
    const payload = {
      bio:         editForm.bio,
      firstName:   editForm.firstName,
      lastName:    editForm.lastName,
      gender:      editForm.gender,
      preference:  editForm.preference,
      interests:   editForm.interests,
      profile:     editForm.profile,
      pictures:    editForm.pictures,
      location:    editForm.location,
      birthday:    editForm.birthday
    }
    const { data } = await axios.put(
      `${import.meta.env.VITE_API_URL}/users/me`,
      payload,
      { headers: { Authorization:`Bearer ${authStore.token}` } }
    )

    Object.assign(user, {
      bio:         data.bio        || user.bio,
      first_name:  data.firstName  || user.first_name,
      last_name:   data.lastName   || user.last_name,
      gender:      data.gender     || user.gender,
      preference:  data.preference || user.preference,
      interests:   Array.isArray(data.interests) ? data.interests : user.interests,
      profile:     data.profile    || user.profile,
      pictures:    Array.isArray(data.pictures) ? data.pictures : user.pictures,
      location:    normalizeLocation(data.location),
      birthday:    data.birthday   || user.birthday,
      // last_connect is read-only, so we leave it unchanged
    })

    editSuccess.value = 'Profile updated successfully.'
    editMode.value    = false
  } catch (err) {
    editError.value = err.response?.data?.message || 'Failed to save changes.'
  }
}

// delete
async function deleteProfile() {
  if (!window.confirm('Delete your profile?')) return
  try {
    await axios.delete(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization:`Bearer ${authStore.token}` } }
    )
    authStore.removeToken()
    router.push({ name: 'Register' })
  } catch (err) {
    console.error('Delete failed', err)
  }
}
</script>

<style scoped>
.profile-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding: 24px 0;
}
.action-buttons > .v-btn {
  margin: 0 8px;
}
</style>
