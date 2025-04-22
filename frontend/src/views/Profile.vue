<template>
  <v-container>
    <v-card class="pa-4" max-width="800" mx-auto>
      <v-card-title>
        <div class="d-flex justify-space-between align-center" style="width:100%">
          <span>My Profile</span>
          <v-btn text v-if="!editMode" @click="startEdit">Edit Profile</v-btn>
          <v-btn text v-if="editMode" @click="cancelEdit">Cancel</v-btn>
        </div>
      </v-card-title>
      <v-divider></v-divider>

      <v-card-text>
        <div v-if="!editMode">
          <v-list two-line>
            <v-list-item>
              <v-list-item-content>
                <v-list-item-title>Email</v-list-item-title>
                <v-list-item-subtitle>{{ user.email }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item>
              <v-list-item-content>
                <v-list-item-title>First Name</v-list-item-title>
                <v-list-item-subtitle>{{ user.first_name }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item>
              <v-list-item-content>
                <v-list-item-title>Last Name</v-list-item-title>
                <v-list-item-subtitle>{{ user.last_name }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item v-if="user.gender">
              <v-list-item-content>
                <v-list-item-title>Gender</v-list-item-title>
                <v-list-item-subtitle>{{ user.gender }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item v-if="user.preference">
              <v-list-item-content>
                <v-list-item-title>Preference</v-list-item-title>
                <v-list-item-subtitle>{{ user.preference }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item v-if="user.interests.length">
              <v-list-item-content>
                <v-list-item-title>Interests</v-list-item-title>
                <v-list-item-subtitle>
                  <v-chip-group multiple>
                    <v-chip v-for="tag in user.interests" :key="tag">{{ tag }}</v-chip>
                  </v-chip-group>
                </v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item v-if="user.profile">
              <v-list-item-content>
                <v-list-item-title>Profile Picture</v-list-item-title>
                <v-list-item-subtitle>
                  <img :src="user.profile" alt="Profile" style="max-width:100px; border-radius:8px;" />
                </v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>

            <v-list-item v-if="user.pictures.length">
              <v-list-item-content>
                <v-list-item-title>Additional Pictures</v-list-item-title>
                <v-list-item-subtitle>
                  <div class="d-flex flex-wrap">
                    <img
                      v-for="(pic, idx) in user.pictures"
                      :key="idx"
                      :src="pic"
                      alt="Pic"
                      style="width:80px; height:80px; object-fit:cover; margin:4px; border-radius:8px;"
                    />
                  </div>
                </v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>
          </v-list>
        </div>

        <div v-else>
          <v-form ref="editFormRef" v-model="validEdit">
            <v-text-field
              v-model="editForm.firstName"
              label="First Name"
              :rules="[rules.required]"
            />
            <v-text-field
              v-model="editForm.lastName"
              label="Last Name"
              :rules="[rules.required]"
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
          </v-form>
          <v-alert v-if="editError" type="error" dense>{{ editError }}</v-alert>
          <v-alert v-if="editSuccess" type="success" dense>{{ editSuccess }}</v-alert>
        </div>
      </v-card-text>

      <v-card-actions v-if="editMode">
        <v-btn
          color="primary"
          @click="saveEdit"
          :disabled="!validEdit"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'

const user = reactive({
  email: '',
  first_name: '',
  last_name: '',
  gender: '',
  preference: '',
  interests: [],
  profile: '',
  pictures: [],
  last_connect: '',
})

const editMode = ref(false)
const editForm = reactive({
  firstName: '',
  lastName: '',
  gender: '',
  preference: '',
  interests: [],
  profile: '',
  pictures: [],
})
const validEdit = ref(false)
const editFormRef = ref(null)
const editError = ref('')
const editSuccess = ref('')

const rules = { required: (v) => !!v || 'Required' }
const genders = ['Male', 'Female', 'Other']

onMounted(async () => {
  if (!authStore.token) return
  try {
    const res = await axios.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    })
    const data = res.data
    Object.assign(user, {
      email: data.email,
      first_name: data.first_name,
      last_name: data.last_name,
      gender: data.gender || '',
      preference: data.preference || '',
      interests: Array.isArray(data.interests) ? data.interests : [],
      profile: data.profile || '',
      pictures: Array.isArray(data.pictures) ? data.pictures : [],
      last_connect: data.last_connect,
    })
  } catch (err) {
    console.error('Failed to fetch profile', err)
  }
})

function startEdit() {
  editForm.firstName = user.first_name
  editForm.lastName = user.last_name
  editForm.gender = user.gender
  editForm.preference = user.preference
  editForm.interests = [...(user.interests || [])]
  editForm.profile = user.profile
  editForm.pictures = [...(user.pictures || [])]
  editError.value = ''
  editSuccess.value = ''
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
}

async function saveEdit() {
  if (editFormRef.value && !editFormRef.value.validate()) return

  try {
    editError.value = ''
    editSuccess.value = ''
    const res = await axios.put(
      `${import.meta.env.VITE_API_URL}/users/me`,
      {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        gender: editForm.gender,
        preference: editForm.preference,
        interests: editForm.interests,
        profile: editForm.profile,
        pictures: editForm.pictures,
      },
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
      }
    )
    const data = res.data

    Object.assign(user, {
      first_name: data.first_name,
      last_name: data.last_name,
      gender: data.gender || '',
      preference: data.preference || '',
      interests: Array.isArray(data.interests) ? data.interests : [],
      profile: data.profile || '',
      pictures: Array.isArray(data.pictures) ? data.pictures : [],
    })
    editSuccess.value = 'Profile updated successfully.'
    editMode.value = false
  } catch (err) {
    editError.value = err.response?.data?.message || 'Failed to save changes.'
  }
}
</script>
