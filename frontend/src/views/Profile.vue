<!-- src/views/Profile.vue -->
<template>
  <v-container fluid class="pa-0 profile-container">
    <div class="profile-wrapper">
      <!-- PROFILE CARD -->
      <v-card class="pa-4" max-width="800">
        <v-card-title>
          <div class="d-flex justify-space-between align-center" style="width:100%">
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

// reactive user data; location is now an object
const user = reactive({
  email:        '',
  bio:          '',
  first_name:   '',
  last_name:    '',
  gender:       '',
  preference:   '',
  interests:    [],
  profile:      '',
  pictures:     [],
  location:     { y: null, x: null },
  birthday:     '',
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
  location:    { y: null, x: null },
  birthday:    ''
})
const editError   = ref('')
const editSuccess = ref('')

const rules = {
  required: v => !!v || 'Required',
  email:    v => /.+@.+\..+/.test(v) || 'E-mail must be valid',
  minLen:   v => v.length >= 3 || 'At least 3 characters',
  maxLen:   max => v => (v?.length ?? 0) <= max || `At most ${max} chars`,
  minTags:  v => v.length >= 1 || 'At least one tag',
  maxTags:  v => v.length <= 10 || 'No more than 10 tags',
  // rule such that birthday is not in the future and not younger than 18 years, must account for days and months and leap years
  birthday: v => {
    const today = new Date()
    const birthDate = new Date(v)
    const age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return (age >= 18) || 'You must be at least 18 years old'
  },
}
const genders = ['male','female','other']

// load profile once
onMounted(async () => {
  if (!authStore.token) return
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    Object.assign(user, {
      email:        data.email,
      bio:          data.bio || '',
      first_name:   data.first_name,
      last_name:    data.last_name,
      gender:       data.gender || '',
      preference:   data.preference || '',
      interests:    Array.isArray(data.interests) ? data.interests : [],
      profile:      data.profile || '',
      pictures:     Array.isArray(data.pictures) ? data.pictures : [],
      location:     data.location || { y: null, x: null },
      birthday:     data.birthday || '',
    })
  } catch (err) {
    console.error('Failed to fetch profile', err)
  }
})

// enter edit mode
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

// cancel edit
function cancelEdit() {
  editMode.value = false
}

// browser geo
function getLocation() {
  editError.value = ''
  if (!navigator.geolocation) {
    editError.value = 'Geolocation not supported'
    return
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      editForm.location = {
        y: pos.coords.latitude,
        x: pos.coords.longitude
      }
    },
    err => {
      editError.value = `Error: ${err.message}`
    }
  )
}

// IP lookup
async function useIpLocation() {
  editError.value = ''
  try {
    const { data } = await axios.get('https://ipapi.co/json/')
    editForm.location = {
      y: data.latitude,
      x: data.longitude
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
      { headers:{ Authorization:`Bearer ${authStore.token}` }}
    )

    Object.assign(user, {
      email:        data.email ?? user.email,
      bio:          data.bio   ?? user.bio,
      first_name:   data.firstName   ?? user.first_name,
      last_name:    data.lastName    ?? user.last_name,
      gender:       data.gender      ?? user.gender,
      preference:   data.preference  ?? user.preference,
      interests:    Array.isArray(data.interests) ? data.interests : user.interests,
      profile:      data.profile     ?? user.profile,
      pictures:     Array.isArray(data.pictures)  ? data.pictures  : user.pictures,
      location:     data.location    || { y: null, x: null },
      birthday:     data.birthday    || user.birthday,
    })
    editSuccess.value = 'Profile updated successfully.'
    editMode.value    = false
  } catch (err) {
    editError.value = err.response?.data?.message || 'Failed to save changes.'
  }
}

// delete account
async function deleteProfile() {
  if (!window.confirm('Are you sure you want to delete your profile?')) return
  try {
    await axios.delete(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers:{ Authorization:`Bearer ${authStore.token}` }}
    )
    authStore.removeToken()
    router.push({ name:'Register' })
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
  justify-content: center;
  gap: 24px;
  padding: 24px 0;
}
.action-buttons > .v-btn {
  margin: 0 8px;
}
</style>
