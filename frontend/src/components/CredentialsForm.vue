<template>
  <v-card flat>
    <!-- INDEX-BASED TABS -->
    <v-tabs v-model="tabIndex" background-color="transparent" grow>
      <v-tab>Change Password</v-tab>
      <v-tab>Change Email</v-tab>
    </v-tabs>

    <v-divider class="my-2" />

    <!-- PASSWORD FORM -->
    <div v-if="tabIndex === 0">
      <v-form ref="pwdFormRef" v-model="validPwd" lazy-validation>
        <v-text-field
          v-model="pwdForm.oldPassword"
          label="Current Password"
          :type="showOld ? 'text' : 'password'"
          :append-icon="showOld ? 'mdi-eye' : 'mdi-eye-off'"
          @click:append="showOld = !showOld"
          :rules="[rules.required]"
        />
        <v-text-field
          v-model="pwdForm.newPassword"
          label="New Password"
          :type="showNew ? 'text' : 'password'"
          :append-icon="showNew ? 'mdi-eye' : 'mdi-eye-off'"
          @click:append="showNew = !showNew"
          :rules="[rules.required, rules.min(3)]"
        />

        <v-btn
          color="primary"
          class="mt-3"
          :disabled="!validPwd"
          @click="submitPassword"
        >
          Update Password
        </v-btn>
      </v-form>
    </div>

    <!-- EMAIL FORM -->
    <div v-else>
      <v-form ref="emailFormRef" v-model="validEmail" lazy-validation>
        <!-- require current password to change email -->
        <v-text-field
          v-model="emailForm.password"
          label="Current Password"
          :type="showEmail ? 'text' : 'password'"
          :append-icon="showEmail ? 'mdi-eye' : 'mdi-eye-off'"
          @click:append="showEmail = !showEmail"
          :rules="[rules.required]"
        />
        <v-text-field
          v-model="emailForm.newEmail"
          label="New Email"
          :rules="[rules.required, rules.email]"
        />

        <v-btn
          color="primary"
          class="mt-3"
          :disabled="!validEmail"
          @click="submitEmail"
        >
          Update Email
        </v-btn>
      </v-form>
    </div>

    <!-- SHARED ALERT -->
    <v-alert
      v-if="alert.message"
      :type="alert.type"
      dense
      class="mt-4"
    >
      {{ alert.message }}
    </v-alert>
  </v-card>
</template>

<script setup>
import { ref, reactive } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'

const tabIndex = ref(0)

// PASSWORD
const pwdFormRef = ref(null)
const pwdForm    = reactive({ oldPassword: '', newPassword: '' })
const validPwd   = ref(false)
const showOld    = ref(false)
const showNew    = ref(false)

// EMAIL
const emailFormRef = ref(null)
const emailForm    = reactive({ password: '', newEmail: '' })
const validEmail   = ref(false)
const showEmail    = ref(false)

const alert = reactive({ message: '', type: 'success' })

// RULES
const rules = {
  required: v => !!v || 'Required.',
  min: len  => v => (v && v.length >= len) || `Min ${len} characters.`,
  email:   v => /.+@.+\..+/.test(v) || 'Must be a valid email.',
}

// SUBMIT HANDLERS
async function submitPassword() {
  if (pwdFormRef.value && !pwdFormRef.value.validate()) return
  alert.message = ''
  try {
    await axios.put(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      {
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword
      },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    alert.type    = 'success'
    alert.message = 'Password updated successfully.'
    pwdForm.oldPassword = ''
    pwdForm.newPassword = ''
    validPwd.value = false
  } catch (err) {
    alert.type    = 'error'
    alert.message = err.response?.data?.message || 'Failed to update password.'
  }
}

async function submitEmail() {
  if (emailFormRef.value && !emailFormRef.value.validate()) return
  alert.message = ''
  try {
    await axios.put(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      {
        oldPassword: emailForm.password,
        newEmail: emailForm.newEmail
      },
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    alert.type    = 'success'
    alert.message = 'Email updated successfully.'
    emailForm.password = ''
    emailForm.newEmail = ''
    validEmail.value   = false
  } catch (err) {
    alert.type    = 'error'
    alert.message = err.response?.data?.message || 'Failed to update email.'
  }
}
</script>

<style scoped>
.mt-3 { margin-top: 16px; }
.mt-4 { margin-top: 16px; }
</style>
