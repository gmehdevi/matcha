// src/main.js
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import { register } from 'swiper/element/bundle'

register()

createApp(App)
  .use(router)
  .use(vuetify)
  .mount('#app')
