<template>
  <v-container class="d-flex justify-center">
    <v-card class="pa-4 auth-card">
      <v-card-title>Register</v-card-title>
      <v-card-text>
        <v-form ref="formRef" v-model="valid">
          <v-text-field
            v-model="form.email"
            label="Email"
            :rules="[rules.required, rules.email]"
            required
          />
          <v-text-field
            v-model="form.username"
            label="Username"
            :rules="[rules.required]"
            required
          />
          <v-text-field
            v-model="form.firstName"
            label="First Name"
            :rules="[rules.required]"
            required
          />
          <v-text-field
            v-model="form.lastName"
            label="Last Name"
            :rules="[rules.required]"
            required
          />
          <v-text-field
            v-model="form.password"
            label="Password"
            type="password"
            :rules="[rules.required, rules.passwordStrength]"
            required
          />
          <v-text-field
            v-model="form.confirmPassword"
            label="Confirm Password"
            type="password"
            :rules="[rules.required, confirmPasswordRule]"
            required
          />
        </v-form>
        <v-alert v-if="error" type="error" dense>{{ error }}</v-alert>
      </v-card-text>
      <v-card-actions>
        <v-btn color="primary" @click="onRegister" :disabled="!valid">
          Register
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router  = useRouter()
const formRef = ref(null)
const valid   = ref(false)

const form = reactive({
  email:           '',
  username:        '',
  firstName:       '',
  lastName:        '',
  password:        '',
  confirmPassword: '',
})

const rules = {
  required: value => !!value || 'This field is required',
  email:    value => /.+@.+\..+/.test(value) || 'Invalid email format',
  passwordStrength: value => {
    const strongRe = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/
    return strongRe.test(value) ||
      'Password must be at least 8 chars, include uppercase, lowercase, number & special char'
  }
}

const confirmPasswordRule = value =>
  value === form.password || 'Passwords do not match'

const error = ref('')

const onRegister = async () => {
  if (formRef.value && !formRef.value.validate()) return

  try {
    error.value = ''
    await axios.post(`${import.meta.env.VITE_API_URL}/users`, {
      email:     form.email,
      username:  form.username,
      password:  form.password,
      firstName: form.firstName,
      lastName:  form.lastName,
    })
    router.push({ name: 'Login' })
  } catch (err) {
    error.value =
      err.response?.data?.message ||
      'Registration failed.'
  }
}
</script>

<style scoped>
.auth-card {
  width: min(520px, 90vw);
}
</style>
