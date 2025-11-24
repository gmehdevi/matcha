// src/main.js
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import { register } from 'swiper/element/bundle'
import './services/http'
import GlobalError from './components/GlobalError.vue'

register()

if (import.meta.env.PROD) {
  // Suppress console noise in production
  const noop = () => {}
  console.log = noop
  console.warn = noop
  console.error = noop
}

createApp(App)
  .component('GlobalError', GlobalError)
  .use(router)
  .use(vuetify)
  .mount('#app')
