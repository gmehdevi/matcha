<!-- src/views/Home.vue -->
<template>
  <div>
    <div v-if="!isAuthenticated" class="mx-auto" style="max-width:600px">
      <v-card class="pa-4">
        <v-card-title>Welcome to Matcha!</v-card-title>
        <v-card-text>
          Please
          <router-link :to="{ name: 'Login' }">log in</router-link>
          or
          <router-link :to="{ name: 'Register' }">register</router-link>
          to continue.
        </v-card-text>
      </v-card>
    </div>

    <div v-else-if="loading" class="text-center pa-4">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <div v-else-if="!profileComplete" class="mx-auto" style="max-width:600px">
      <v-card class="pa-4">
        <v-card-title>Almost there!</v-card-title>
        <v-card-text>
          Your profile is not complete yet. Please fill out all required fields before you start matching.
        </v-card-text>
        <v-card-actions>
          <v-btn color="primary" :to="{ name: 'Profile' }">
            Complete your profile
          </v-btn>
        </v-card-actions>
      </v-card>
    </div>

    <div v-else>
      <v-card class="pa-4 mx-auto" style="max-width:600px">
        <v-card-title>
          Welcome back, {{ user.first_name }}!
        </v-card-title>
        <v-card-text>
          Ready to find your match? 👇
        </v-card-text>
      </v-card>
      <Match />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'
import { useRouter } from 'vue-router'
import Match from '../components/Match.vue'

const router = useRouter()

const isAuthenticated = computed(() => !!authStore.token)

const loading = ref(false)
const user = ref(null)

onMounted(async () => {
  if (!authStore.token) return
  loading.value = true
  try {
    const { data } = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    user.value = data
  } catch {
    authStore.removeToken()
    router.replace({ name: 'Home' })
  } finally {
    loading.value = false
  }
})

const profileComplete = computed(() => {
  if (!user.value) return false
  const { first_name, last_name, gender, preference, interests, profile } = user.value
  return (
    !!first_name &&
    !!last_name &&
    !!gender &&
    !!preference &&
    Array.isArray(interests) &&
    interests.length > 0 &&
    !!profile
  )
})
</script>

<style scoped>
.mx-auto {
  margin-left: auto;
  margin-right: auto;
}
.text-center {
  text-align: center;
}
</style>
