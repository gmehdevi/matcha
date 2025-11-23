<template>
  <v-container class="d-flex flex-column align-center justify-center fill-height">
    <v-card class="pa-6 text-center auth-card" elevation="2">
      <v-alert v-if="state === 'reset-success'" type="success" class="mb-6" variant="tonal">
        Password reset successfully!
      </v-alert>
      <v-alert v-else-if="state === 'reset-failed' || state === 'email-failed'" type="error" class="mb-6"
        variant="tonal">
        {{ message || "Error, please try again." }}
      </v-alert>
      <v-alert v-else-if="state === 'email-sent'" type="success" class="mb-6" variant="tonal">
        The request has been successfully submitted. <br /> You can safely close this window.
      </v-alert>

      <h2 class="mb-4">Reset Your Password</h2>

      <div v-if="state === 'idle' || state === 'email-failed'">
        <p class="text-subtitle-1 mb-4">
          If we find an associated account, we will send an email with a link to reset the password.
        </p>
        <v-form ref="sendFormRef" v-model="sendFormValid" lazy-validation>
          <v-text-field v-model="email" lable="Email" type="email" required :rules="[rules.email]" />
          <v-btn color="primary" :loading="loading" :disabled="!sendFormValid" @click="sendResetEmail" block>
            Send Reset Email
          </v-btn>
        </v-form>
      </div>
      <v-form v-else-if="state == 'code-validation'" ref="formRef" v-model="formValid" lazy-validation>
        <v-text-field v-model="newPassword" label="Password" type="password"
          :rules="[rules.required, rules.passwordStrength]" required />
        <v-text-field v-model="confirmPassword" label="Confirm Password" type="password"
          :rules="[rules.required, rules.confirmPasswordRule]" required />
        <v-btn color="primary" block :loading="loading" :disabled="!formValid" @click="submit">
          Reset Password
        </v-btn>

      </v-form>
      <div v-else-if="state === 'reset-success'" class="mt-4">
        <p class="text-subtitle-1 mb-4">
          Login to continue.
        </p>
        <v-btn color="primary" @click="goLogin" block>
          Login
        </v-btn>
      </div>


      <div v-if="state == 'reset-failed'" class="mt-4">
        <a href="#" @click="goLogin" class="text-decoration-underline">
          resend
        </a>
        email
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

const route = useRoute()
const router = useRouter()

const newPassword = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const formValid = ref(false)
const formRef = ref(null)
const email = ref('')
const sendFormValid = ref(false);
const sendFormRef = ref(null);

const alert = ref({ message: '', type: 'success' })

const state = ref('idle'); // possible values: idle, reset-success, reset-failed, submit-reset, code-validation
const message = ref();

let queryCode = ''

// Validation rules
const rules = {
  passwordStrength: value => {
    const strongRe = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/
    return strongRe.test(value) ||
      'Password must be at least 8 chars, include uppercase, lowercase, number & special char'
  },
  // passwordStrength: value => true,
  email: value => /.+@.+\..+/.test(value) || 'Invalid email format',
  confirmPasswordRule: value =>
    value === newPassword.value || 'Passwords do not match'
}


onMounted(() => {
  queryCode = route.query.code
  if (queryCode) {
    state.value = 'code-validation';
  }
})

const goLogin = () => {
  router.push({ name: "Login" });
};

const sendResetEmail = async () => {
  if (!sendFormRef.value.validate()) return

  try {
    loading.value = true;

    await axios.post(`${API}/auth/send_password_reset_email`, { email: email.value }, {});
    state.value = 'email-sent';
  } catch (err) {
    state.value = 'email-failed';
    message.value = err.response?.data?.message || ''
  } finally {
    loading.value = false;
  }
}

const submit = async () => {
  if (!formRef.value.validate()) return

  loading.value = true
  alert.value.message = ''

  try {
    await axios.post(`${API}/auth/forgot_password`, {
      code: queryCode,
      newPassword: newPassword.value,
    })
    state.value = 'reset-success';

  } catch (err) {
    state.value = 'reset-failed'
    message.value = err.response?.data?.message || ''
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-card {
  width: min(520px, 90vw);
}
</style>
