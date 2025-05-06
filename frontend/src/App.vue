<!-- src/App.vue -->
<template>
  <v-app>
    <v-app-bar app color="primary" dark>
      <v-toolbar-title>
        <router-link to="/" class="white--text text-decoration-none">
          Matcha
        </router-link>
      </v-toolbar-title>
      <v-spacer />
      <v-toolbar-items>
        <v-btn text v-if="!isAuthenticated" :to="{ name: 'Login' }">
          Login
        </v-btn>
        <v-btn text v-if="!isAuthenticated" :to="{ name: 'Register' }">
          Register
        </v-btn>
        <v-btn
          text
          v-if="isAuthenticated"
          :to="{ name: 'Search' }"
        >
          Search
        </v-btn>
        <v-btn text v-if="isAuthenticated" :to="{ name: 'Profile' }">
          Profile
        </v-btn>
        <v-btn text v-if="isAuthenticated" @click="logout">
          Logout
        </v-btn>
      </v-toolbar-items>
    </v-app-bar>

    <v-main>
      <v-container fluid class="fill-height center-content pa-0">
        <router-view />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { authStore } from './store/auth'

const router = useRouter()
const isAuthenticated = computed(() => !!authStore.token)

onMounted(async () => {
  if (!authStore.token) return
  try {
    await axios.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
    })
  } catch {
    authStore.removeToken()
    router.replace({ name: 'Home' })
  }
})

function logout() {
  authStore.removeToken()
  router.push({ name: 'Home' })
}
</script>

<style scoped>
.fill-height {
  height: calc(100vh - 64px);
}
.center-content {
  display: flex;
  align-items: center;
  justify-content: center;
}
.pa-0 {
  padding: 0 !important;
}
.white--text {
  color: white !important;
}
.text-decoration-none {
  text-decoration: none !important;
}
</style>
