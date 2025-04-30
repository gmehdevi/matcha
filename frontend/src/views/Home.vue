<template>
  <div>
    <div v-if="!isAuthenticated">
      <v-card class="pa-4" max-width="600">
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

    <div v-else>
      <Match />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'
import Match from '../components/Match.vue'

const isAuthenticated = computed(() => !!authStore.token)

onMounted(async () => {
  if (!authStore.token) return
  try {
    await axios.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    })
  } catch {
    authStore.removeToken()
  }
})
</script>

<style scoped>
</style>
