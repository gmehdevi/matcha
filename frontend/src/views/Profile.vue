<!-- src/views/Profile.vue -->
<template>
  <v-container fluid class="pa-0 profile-container">
    <div class="profile-wrapper">
      <!-- PROFILE CARD -->
      <v-card class="pa-4 profile-card">
        <v-card-title>
          <div>
            <span>My Profile</span>
            <div class="action-buttons">
              <v-btn text v-if="!editMode" @click="startEdit">Edit Profile</v-btn>
              <v-btn text color="error" v-if="!editMode" @click="deleteProfile">
                Delete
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
      <v-card class="pa-4 mt-6 profile-card">
        <v-card-title>Account Credentials</v-card-title>
        <v-divider />
        <v-card-text>
          <CredentialsForm />
        </v-card-text>
      </v-card>

      <RelationHistory class="mt-6 profile-card" />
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
import RelationHistory from '../components/RelationHistory.vue'

const router = useRouter()

// --------- helpers ---------

// normalize incoming data.location into { x: number|null, y: number|null }
function normalizeLocation(loc) {
  if (!loc) return { x: null, y: null }
  if (typeof loc === 'object' && 'x' in loc && 'y' in loc) {
    const x = Number(loc.x)
    const y = Number(loc.y)
    return {
      x: Number.isFinite(x) ? x : null,
      y: Number.isFinite(y) ? y : null
    }
  }
  const str = String(loc).replace(/[()]/g, '')
  const [xRaw, yRaw] = str.split(',')
  const x = parseFloat(xRaw)
  const y = parseFloat(yRaw)
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y }
  return { x: null, y: null }
}

// sanitize location *before* sending to backend
// - returns { x, y } if both finite numbers
// - returns undefined if invalid (so we don't include "location" in payload at all)
function sanitizeOutgoingLocation(loc) {
  if (!loc || typeof loc !== 'object') return undefined
  const x = Number(loc.x)
  const y = Number(loc.y)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined
  return { x, y }
}

// safe trim helper
function trimString(v) {
  return typeof v === 'string' ? v.trim() : ''
}

// sanitize string array (interests, pictures, etc.)
function sanitizeStringArray(arr, { max = 50 } = {}) {
  if (!Array.isArray(arr)) return []
  const seen = new Set()
  const out = []
  for (const item of arr) {
    if (typeof item !== 'string') continue
    const s = item.trim()
    if (!s) continue
    if (seen.has(s)) continue
    seen.add(s)
    out.push(s)
    if (out.length >= max) break
  }
  return out
}

// validate/sanitize birthday (YYYY-MM-DD-ish)
function sanitizeBirthday(v) {
  const s = trimString(v)
  if (!s) return undefined
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return undefined
  // Keep original string format if backend expects date string
  return s
}

// allowed genders & preferences (front-end guard)
// adjust preferences list to whatever your backend expects
const genders = ['male','female','other']
const preferences = ['male','female','other','both']

// --------- reactive state ---------

// user data as used by view
const user = reactive({
  email:         '',
  bio:           '',
  first_name:    '',
  last_name:     '',
  gender:        '',
  preference:    '',
  fame_rating:   null,
  relation_to_me: null,
  relation_by_me: null,
  is_connected:  false,
  interests:     [],
  profile:       '',
  pictures:      [],
  location:      { x: null, y: null },
  birthday:      '',
  last_connect:  ''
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

// validation rules (used by ProfileEdit)
const rules = {
  required: v => !!v || 'Required',
  email:    v => /.+@.+\..+/.test(v) || 'E-mail must be valid',
  minLen:   v => (v?.length ?? 0) >= 3 || 'At least 3 characters',
  maxLen:   max => v => (v?.length ?? 0) <= max || `At most ${max} chars`,
  minTags:  v => (v?.length ?? 0) >= 1 || 'At least one tag',
  maxTags:  v => (v?.length ?? 0) <= 10 || 'No more than 10 tags',
  birthday: v => {
    if (!v) return true
    const today = new Date()
    const bd = new Date(v)
    if (Number.isNaN(bd.getTime())) return 'Invalid date'
    let age = today.getFullYear() - bd.getFullYear()
    const m = today.getMonth() - bd.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) age--
    return age >= 18 || 'You must be at least 18 years old'
  }
}

// --------- load profile on mount ---------

  onMounted(async () => {
  if (!authStore.token) return
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    if (data.mustVerify) {
      router.push({ name: 'Verify' })
      return
    }
    Object.assign(user, {
      email:        data.email,
      bio:          data.bio        || '',
      first_name:   data.first_name,
      last_name:    data.last_name,
      gender:       data.gender     || '',
      preference:   data.preference || '',
      fame_rating:  data.fame_rating ?? null,
      relation_to_me: data.them_to_me ?? null,
      relation_by_me: data.me_to_them ?? null,
      is_connected: Boolean(data.is_connected),
      interests:    Array.isArray(data.interests) ? data.interests : [],
      profile:      data.profile    || '',
      pictures:     Array.isArray(data.pictures) ? data.pictures : [],
      location:     normalizeLocation(data.location),
      birthday:     data.birthday   || '',
      last_connect: data.last_connect || ''
    })
  } catch (err) {
    editError.value = 'Unable to load your profile. Please sign in again.'
    authStore.removeToken()
    router.replace({ name: 'Home' })
  }
})

// --------- edit-mode toggles ---------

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
  if (!editForm.location?.x && !editForm.location?.y) {
    useIpLocation()
  }
}

function cancelEdit() {
  editMode.value = false
}

// --------- geolocation ---------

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

// --------- build strictly validated payload ---------

function buildUpdatePayloadFromEditForm() {
  const payload = {}

  // Strings
  const bio = trimString(editForm.bio)
  if (bio) payload.bio = bio

  const firstName = trimString(editForm.firstName)
  if (firstName) payload.firstName = firstName

  const lastName = trimString(editForm.lastName)
  if (lastName) payload.lastName = lastName

  const gender = trimString(editForm.gender)
  if (genders.includes(gender)) {
    payload.gender = gender
  }

  const pref = trimString(editForm.preference)
  if (preferences.includes(pref)) {
    payload.preference = pref
  }

  const profileUrl = trimString(editForm.profile)
  if (profileUrl) {
    payload.profile = profileUrl
  }

  // Arrays
  const interests = sanitizeStringArray(editForm.interests, { max: 10 })
  if (interests.length) {
    payload.interests = interests
  } else {
    // you can decide whether empty interests means "clear all" or "leave as is"
    // leaving it out means "leave as is"
  }

  const pictures = sanitizeStringArray(editForm.pictures, { max: 10 })
  if (pictures.length) {
    payload.pictures = pictures
  }

  // Location
  const safeLoc = sanitizeOutgoingLocation(editForm.location)
  if (safeLoc) {
    payload.location = safeLoc
  }

  // Birthday
  const bd = sanitizeBirthday(editForm.birthday)
  if (bd) {
    payload.birthday = bd
  }

  return payload
}

// --------- save changes ---------

async function saveEdit() {
  // form-level rules already ran, but we still guard here
  if (!validEdit.value) {
    editError.value = 'Please fix validation errors before saving.'
    return
  }

  try {
    editError.value   = ''
    editSuccess.value = ''

    const payload = buildUpdatePayloadFromEditForm()

    if (!Object.keys(payload).length) {
      editError.value = 'Nothing to update.'
      return
    }

    const { data } = await axios.put(
      `${import.meta.env.VITE_API_URL}/users/me`,
      payload,
      { headers: { Authorization:`Bearer ${authStore.token}` } }
    )

    // map backend row back into user state
    Object.assign(user, {
      bio:         data.bio        ?? user.bio,
      first_name:  data.first_name ?? user.first_name,
      last_name:   data.last_name  ?? user.last_name,
      gender:      data.gender     ?? user.gender,
      preference:  data.preference ?? user.preference,
      interests:   Array.isArray(data.interests) ? data.interests : user.interests,
      profile:     data.profile    ?? user.profile,
      pictures:    Array.isArray(data.pictures) ? data.pictures : user.pictures,
      location:    normalizeLocation(data.location),
      birthday:    data.birthday   ?? user.birthday,
      is_connected: data.is_connected ?? user.is_connected,
      // last_connect is read-only; we don't touch it here
    })

    editSuccess.value = 'Profile updated successfully.'
    editMode.value    = false
  } catch (err) {
    editError.value = err.response?.data?.message || 'Failed to save changes.'
  }
}

// --------- delete ---------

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
    editError.value = 'Failed to delete profile. Please try again.'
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
.profile-card {
  width: min(900px, 95vw);
}

@media (max-width: 600px) {
  .profile-card { width: 100%; }
  .action-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
  .action-buttons > .v-btn { margin: 0; flex: 1 1 120px; }
}
</style>
