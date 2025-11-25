// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import axios from 'axios'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Profile from '../views/Profile.vue'
import Search from '../views/Search.vue'
import Chat from '../views/Chat.vue'
import Verify from '../components/Verify.vue'
import PasswordReset from '../components/PasswordReset.vue'
import { authStore } from '../store/auth'
import RelationHistory from '../components/RelationHistory.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/login', name: 'Login', component: Login },
  { path: '/register', name: 'Register', component: Register },
  { path: '/profile', name: 'Profile', component: Profile, meta: { requiresAuth: true } },
  { path: '/search', name: 'Search', component: Search, meta: { requiresAuth: true, requiresProfile: true } },
  { path: '/chat', name: 'Chat', component: Chat, meta: { requiresAuth: true, requiresProfile: true } },
  { path: '/history', name: 'History', component: RelationHistory, meta: { requiresAuth: true, requiresProfile: true } },
  { path: '/verify', name: "Verify", component: Verify, meta: { requiresAuth: true } },
  { path: '/reset_password', name: "ResetPassword", component: PasswordReset },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
let cachedProfile = null
let lastProfileCheck = 0

function isProfileComplete(profile) {
  if (!profile) return false
  const interestsOk = Array.isArray(profile.interests) && profile.interests.length > 0
  return Boolean(
    profile.first_name &&
    profile.last_name &&
    profile.gender &&
    profile.preference &&
    interestsOk &&
    profile.profile
  )
}

async function fetchProfile() {
  const now = Date.now()
  if (cachedProfile && now - lastProfileCheck < 30000) return cachedProfile

  const { data } = await axios.get(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${authStore.token}` }
  })
  cachedProfile = data
  lastProfileCheck = now
  return data
}

router.beforeEach(async (to, from, next) => {
  if (to.meta?.requiresAuth && !authStore.token) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta?.requiresProfile) {
    try {
      const profile = await fetchProfile()
      if (!isProfileComplete(profile)) {
        next({ name: 'Profile', query: { redirect: to.fullPath } })
        return
      }
    } catch {
      authStore.removeToken()
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
  }

  next()
})

export default router
