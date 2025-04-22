<template>
  <v-container>
    <v-card class="pa-4" max-width="600" mx-auto>
      <v-card-title>
        <span v-if="user">
          Welcome back, {{ user.first_name }}!
        </span>
        <span v-else>
          Welcome to Matcha!
        </span>
      </v-card-title>
      <v-card-text>
        <p v-if="!user">
          Please log in or register to continue.
        </p>
        <p v-else>
          Complete your profile to start matching with others.
        </p>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { authStore } from '../store/auth';

const user = ref(null);

onMounted(async () => {
  if (!authStore.token) return;
  try {
    const res = await axios.get(
      `${import.meta.env.VITE_API_URL}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    );
    user.value = res.data;
  } catch (err) {
    console.error('Failed to fetch user profile', err);
  }
});
</script>
