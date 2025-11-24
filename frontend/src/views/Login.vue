<template>
    <v-container class="d-flex flex-column align-center justify-center">
      <v-card class="pa-4 auth-card">
        <v-card-title>Login</v-card-title>
        <v-card-text>
          <v-form ref="formRef" v-model="valid">
            <v-text-field
              v-model="form.email"
              label="Email"
              :rules="[rules.required, rules.email]"
              required
            />
            <v-text-field
              v-model="form.password"
              label="Password"
              type="password"
              :rules="[rules.required]"
              required
            />
          </v-form>
          <v-alert v-if="error" type="error" dense>{{ error }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-btn color="primary" @click="onLogin" :disabled="!valid">Login</v-btn>
          <v-btn v-if="error" @click="goResetPassword" variant="plain">
            reset password
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-container>
  </template>
  
  <script setup>
  import { ref, reactive } from 'vue';
  import { useRouter } from 'vue-router';
  import axios from 'axios';
  import { authStore } from '../store/auth';
  
  const router = useRouter();
  const formRef = ref(null);
  const valid = ref(false);
  
  const form = reactive({
    email: '',
    password: '',
  });
  
  const rules = {
    required: (value) => !!value || 'This field is required',
    email: (value) => /.+@.+\..+/.test(value) || 'Invalid email format',
  };
  
  const error = ref('');
  
  const goResetPassword = () => {
    router.push({ name: "ResetPassword" });
  }

  const onLogin = async () => {
    if (formRef.value && !formRef.value.validate()) return;
  
    try {
      error.value = '';
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/auth/login`, {
        email: form.email,
        password: form.password,
      });
      const { token , mustVerify } = response.data;
      authStore.setToken(token);

      // Check for saved verification code from localStorage
      const savedVerificationCode = localStorage.getItem('verificationCode');
      if (savedVerificationCode) {
        localStorage.removeItem('verificationCode');

        router.push({
          name: 'Verify',
          query: { code: savedVerificationCode }
        });
        return;
      }

      if (mustVerify === true) {
        router.push({ name: 'Verify'});
      } else {
        router.push({ name: 'Home' });
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'Login failed.';
    }
  };
  </script>
  
  <style scoped>
  .auth-card {
    width: min(520px, 90vw);
  }
  </style>
  
