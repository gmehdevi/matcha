<template>
  <v-container class="d-flex flex-column align-center justify-center">
    <v-card v-if="state !== 'verifying'" max-width="500" class="pa-6 text-center" elevation="2">
      <v-alert v-if="state === 'verified'" type="success" class="mb-6" variant="tonal">
        Email verified successfully!
      </v-alert>

      <v-alert v-else-if="state === 'verification-failed'" type="error" class="mb-6" variant="tonal">
        Failed to verify email with this code. Please try again.
      </v-alert>

      <v-alert v-else-if="state === 'unauthorized'" type="warning" class="mb-6" variant="tonal">
        You need to be logged in to verify your email.
      </v-alert>

      <v-alert v-else-if="state === 'email-sent'" type="success" class="mb-6" variant="tonal">
        Verification email sent!
      </v-alert>

      <v-alert v-else-if="state === 'email-send-failed'" type="error" class="mb-6" variant="tonal">
        Failed to send verification email. Check email is correct, and please try again.
      </v-alert>

      <div v-if="state === 'idle' || state === 'email-send-failed'" class="mb-4">
        <h3 class="text-h5 mb-4">Email Verification</h3>
        <p class="text-subtitle-1 mb-6">
          Please verify your email to continue.
        </p>
        <v-btn color="primary" @click="sendVerificationEmail" size="large" block>
          Send Verification Email
        </v-btn>
      </div>

      <div v-else-if="state === 'email-sent'" class="mb-4">
        <h3 class="text-h5 mb-4">Email Verification</h3>
        <p class="text-subtitle-1 mb-4">
          Please check your inbox and click the verification link.
        </p>
        <v-btn color="primary" size="large" block disabled class="mb-4">
          Email Sent
        </v-btn>
        <p class="text-body-2 mt-2">
          Didn't receive the email?
          <template v-if="resendCountdown > 0">
            <span class="text-grey">
              Resend in {{ resendCountdown }} seconds
            </span>
          </template>
          <template v-else>
            <a href="#" @click.prevent="sendVerificationEmail" class="text-decoration-underline">
              Resend verification email
            </a>
          </template>
        </p>
        <v-progress-linear v-if="resendCountdown > 0" :model-value="(resendCountdown / 30) * 100" color="primary"
          height="4" rounded class="mt-2"></v-progress-linear>
      </div>

      <div v-else-if="state === 'unauthorized'" class="mb-4">
        <h3 class="text-h5 mb-4">Login Required</h3>
        <p class="text-subtitle-1 mb-6">
          You need to be logged in before you can verify your email. Please login first, then click the verification
          link
          again.
        </p>
        <v-btn color="primary" @click="goToLogin" size="large" block>
          Go to Login
        </v-btn>
      </div>

      <div v-else-if="state === 'verified'" class="mt-4">
        <v-btn color="success" @click="goHome" size="large" block>Go Home</v-btn>
      </div>

      <div v-else-if="state === 'verification-failed'" class="mt-4">
        <v-btn color="primary" @click="sendVerificationEmail" size="large" block>
          Resend Verification Email
        </v-btn>
      </div>
    </v-card>

    <div v-else class="py-12">
      <v-progress-circular indeterminate color="primary" size="64" width="6">
        <span class="text-caption">Verifying</span>
      </v-progress-circular>
      <p class="text-body-1 mt-4 text-center">Verifying your email...</p>
    </div>
  </v-container>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authStore } from '../store/auth'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL

const state = ref('idle') // possible values: idle, verifying, verified, verification-failed, email-sent, email-send-failed, unauthorized
const resendCountdown = ref(0)
const countdownInterval = ref(null)

const route = useRoute()
const router = useRouter()

const startResendCountdown = () => {
  // Clear any existing interval
  if (countdownInterval.value) {
    clearInterval(countdownInterval.value)
  }

  // Set initial countdown value
  resendCountdown.value = 30

  // Start the countdown
  countdownInterval.value = setInterval(() => {
    if (resendCountdown.value > 0) {
      resendCountdown.value--
    } else {
      // Clear the interval when countdown reaches 0
      clearInterval(countdownInterval.value)
      countdownInterval.value = null
    }
  }, 1000)
}

const sendVerificationEmail = async () => {
  try {
    state.value = 'email-sent' // Set to loading state immediately for better UX
    const { data } = await axios.post(`${API}/auth/send_verification_email`,
      {},
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    if (data.success) {
      state.value = 'email-sent'
      startResendCountdown()
    } else {
      state.value = 'email-send-failed'
    }
  } catch (e) {
    console.error('Error sending verification email:', e)
    // Check if the error is due to unauthorized access
    if (e.response && e.response.status === 401) {
      state.value = 'unauthorized'
    } else {
      state.value = 'email-send-failed'
    }
  }
}

const goHome = () => {
  router.push({ name: 'Home' })
}

// New function to navigate to login page
const goToLogin = () => {
  // Save the verification code in localStorage if it exists
  const code = route.query.code
  if (code) {
    localStorage.setItem('verificationCode', code)
  }

  router.push({ name: 'Login' })
  // router.push({ 
  //   name: 'login',
  //   // query: { redirect: route.fullPath } // Pass the current path as redirect parameter
  // })
}

onMounted(async () => {
  const code = route.query.code
  if (code) {
    state.value = 'verifying'
    try {
      const { data } = await axios.post(`${API}/auth/verify?code=${encodeURIComponent(code)}`,
        {},
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      )
      if (data.success) {
        state.value = 'verified'
      } else {
        state.value = 'verification-failed'
      }
    } catch (err) {
      console.error('Error verifying email:', err)

      // Check if the error is due to unauthorized access (401)
      if (err.response && err.response.status === 401) {
        state.value = 'unauthorized'
      } else {
        state.value = 'verification-failed'
      }
    }
  } else {
    // Check if there's a saved verification code from a previous attempt
    const savedCode = localStorage.getItem('verificationCode')
    if (savedCode && authStore.token) {
      // If user is now logged in and has a saved code, try to verify again
      localStorage.removeItem('verificationCode') // Clear the saved code
      router.replace({ query: { ...route.query, code: savedCode } })
    }
  }
})

// Clean up interval when component is unmounted
onBeforeUnmount(() => {
  if (countdownInterval.value) {
    clearInterval(countdownInterval.value)
  }
})
</script>