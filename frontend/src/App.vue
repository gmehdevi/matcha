<template>
  <v-app>
    <NotificationCenter v-if="isAuthenticated" />

    <v-navigation-drawer
      v-model="drawer"
      app
      temporary
    >
      <v-list nav dense>
        <v-list-item
          v-if="!isAuthenticated"
          :to="{ name: 'Login' }"
          link
        >
          <v-list-item-title>Login</v-list-item-title>
        </v-list-item>

        <v-list-item
          v-if="!isAuthenticated"
          :to="{ name: 'Register' }"
          link
        >
          <v-list-item-title>Register</v-list-item-title>
        </v-list-item>

        <v-list-item
          v-if="isAuthenticated"
          :to="{ name: 'Search' }"
          link
        >
          <v-list-item-title>Search</v-list-item-title>
        </v-list-item>

        <v-list-item
          v-if="isAuthenticated"
          :to="{ name: 'Profile' }"
          link
        >
          <v-list-item-title>Profile</v-list-item-title>
        </v-list-item>

        <v-list-item
          v-if="isAuthenticated"
          :to="{ name: 'Chat' }"
          link
        >
          <v-list-item-title>Chat</v-list-item-title>
        </v-list-item>

        <v-list-item
          v-if="isAuthenticated"
          :to="{ name: 'History' }"
          link
        >
          <v-list-item-title>History</v-list-item-title>
        </v-list-item>

        <v-divider v-if="isAuthenticated" class="my-2" />

        <v-list-item
          v-if="isAuthenticated"
          @click="logout"
        >
          <v-list-item-title>Logout</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-navigation-drawer>

    <!-- TOP BAR -->
    <v-app-bar app color="primary" dark>
      <!-- hamburger to open drawer -->
      <v-app-bar-nav-icon @click.stop="drawer = !drawer" />

      <v-toolbar-title class="app-title">
        <router-link to="/" class="white--text text-decoration-none">
          Matcha
        </router-link>
      </v-toolbar-title>

      <v-spacer />

      <!-- KEEP logout here if you want it always visible -->
      <v-btn text v-if="isAuthenticated" @click="logout">
        Logout
      </v-btn>
    </v-app-bar>

    <v-main>
      <router-view />
      <GlobalError />
    </v-main>
  </v-app>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { authStore } from './store/auth'
import { connectSocket, disconnectSocket } from './services/socket.js'
import NotificationCenter from './components/NotificationCenter.vue'
import GlobalError from './components/GlobalError.vue'

export default {
  name: 'App',
  components: { NotificationCenter, GlobalError },
  setup() {
    const router = useRouter()
    const drawer = ref(false)
    const isAuthenticated = computed(() => !!authStore.token)

    onMounted(async () => {
      if (!authStore.token) return

      connectSocket()

      try {
        await axios.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${authStore.token}` }
        })
      } catch {
        authStore.removeToken()
        router.replace({ name: 'Home' })
      }
    })

    function logout() {
      disconnectSocket()
      authStore.removeToken()
      router.push({ name: 'Home' })
    }

    return { drawer, isAuthenticated, logout }
  }
}
</script>

<style>
html, body, #app {
  margin: 0; padding: 0;
  width: 100%;
  min-height: 100vh;
  overflow-x: hidden;
}
.v-application--wrap {
  display: flex; flex-direction: column; height: 100%;
}
.v-main { flex: 1; display: flex; }
.fill-height { height: 100%; }
.center-content {
  display: flex; align-items: center; justify-content: center;
}
.pa-0 { padding: 0 !important; }
.white--text { color: white !important; }
.text-decoration-none { text-decoration: none !important; }
.app-title {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  white-space: nowrap;
  overflow: visible;
  text-overflow: unset;
  font-size: clamp(18px, 4vw, 26px);
  min-width: max-content;
}
.app-title a { display: inline-block; }

:deep(.v-navigation-drawer__scrim),
:deep(.v-overlay__scrim) {
  position: fixed ;
  inset: 0 ;
}
</style>
