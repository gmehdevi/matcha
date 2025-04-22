<template>
  <v-app>
    <v-app-bar app color="primary" dark>
      <v-toolbar-title>
        <router-link to="/" class="white--text text-decoration-none">
          Matcha
        </router-link>
      </v-toolbar-title>

      <v-spacer></v-spacer>

      <v-toolbar-items>
        <v-btn text v-if="!isAuthenticated" :to="{ name: 'Login' }">Login</v-btn>
        <v-btn text v-if="!isAuthenticated" :to="{ name: 'Register' }">Register</v-btn>
        <v-btn text v-if="isAuthenticated" :to="{ name: 'Profile' }">Profile</v-btn>
        <v-btn text v-if="isAuthenticated" @click="logout">Logout</v-btn>
      </v-toolbar-items>
    </v-app-bar>

    <v-main>
      <router-view />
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
  const token = authStore.token
  if (!token) return

  try {
    await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
  } catch (err) {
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
.white--text {
  color: white !important;
}
.text-decoration-none {
  text-decoration: none !important;
}
</style>
