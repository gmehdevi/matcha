// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Profile from '../views/Profile.vue'
import Search from '../views/Search.vue'
import Chat from '../views/Chat.vue'
import Verify from '../components/Verify.vue'
import PasswordReset from '../components/PasswordReset.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/login', name: 'Login', component: Login },
  { path: '/register', name: 'Register', component: Register },
  { path: '/profile', name: 'Profile', component: Profile },
  { path: '/search', name: 'Search', component: Search },
  { path: '/chat', name: 'Chat', component: Chat },
  { path: '/verify', name: "Verify", component: Verify},
  { path: '/reset_password', name: "ResetPassword", component: PasswordReset},
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
