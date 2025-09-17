<!-- src/components/ProfileView.vue -->
<template>
  <v-list two-line>
    <!-- Bio -->
    <v-list-item v-if="user.bio">
      <v-list-item-title>Bio</v-list-item-title>
      <v-list-item-subtitle>{{ user.bio }}</v-list-item-subtitle>
    </v-list-item>

    <!-- First Name -->
    <v-list-item>
      <v-list-item-title>First Name</v-list-item-title>
      <v-list-item-subtitle>{{ user.first_name }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Last Name -->
    <v-list-item>
      <v-list-item-title>Last Name</v-list-item-title>
      <v-list-item-subtitle>{{ user.last_name }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Birthday -->
    <v-list-item v-if="user.birthday">
      <v-list-item-title>Birthday</v-list-item-title>
      <v-list-item-subtitle>{{ formattedBirthday }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Gender -->
    <v-list-item v-if="user.gender">
      <v-list-item-title>Gender</v-list-item-title>
      <v-list-item-subtitle>{{ user.gender }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Preference -->
    <v-list-item v-if="user.preference">
      <v-list-item-title>Preference</v-list-item-title>
      <v-list-item-subtitle>{{ user.preference }}</v-list-item-subtitle>
    </v-list-item>

    <!-- Interests -->
    <v-list-item v-if="user.interests.length">
      <v-list-item-title>Interests</v-list-item-title>
      <v-list-item-subtitle>
        <v-chip-group multiple>
          <v-chip v-for="tag in user.interests" :key="tag">{{ tag }}</v-chip>
        </v-chip-group>
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Profile Picture -->
    <v-list-item v-if="user.profile">
      <v-list-item-title>Profile Picture</v-list-item-title>
      <v-list-item-subtitle>
        <secure-image
          :src="user.profile"
          alt="Profile"
          class="clickable-thumb"
          @click="openLightbox(user.profile)"
        />
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Additional Pictures -->
    <v-list-item v-if="user.pictures.length">
      <v-list-item-title>Additional Pictures</v-list-item-title>
      <v-list-item-subtitle>
        <div class="d-flex flex-wrap">
          <secure-image
            v-for="(pic, idx) in user.pictures"
            :key="idx"
            :src="pic"
            alt="Pic"
            class="clickable-thumb"
            @click="openLightbox(pic)"
          />
        </div>
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Location -->
    <v-list-item v-if="user.location && user.location.x != null">
      <v-list-item-title>Location</v-list-item-title>
      <v-list-item-subtitle>
        {{ user.location.y.toFixed(4) }}, {{ user.location.x.toFixed(4) }}
      </v-list-item-subtitle>
    </v-list-item>

    <!-- Last Connect -->
    <v-list-item v-if="user.last_connect">
      <v-list-item-title>Last Connect</v-list-item-title>
      <v-list-item-subtitle>{{ formattedLastConnect }}</v-list-item-subtitle>
    </v-list-item>
  </v-list>

  <!-- Fullscreen lightbox dialog -->
  <v-dialog
    v-model="lightbox"
    fullscreen
    hide-overlay
    transition="dialog-bottom-transition"
  >
    <v-card class="lightbox-card">
      <v-toolbar flat dense>
        <v-btn icon @click="lightbox = false">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-toolbar>
      <v-card-text class="lightbox-content">
        <secure-image
          :src="currentImage"
          contain
          class="lightbox-image"
        />
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import SecureImage from '../components/SecureImage.vue'

const props = defineProps({
  user: { type: Object, required: true }
})

const lightbox     = ref(false)
const currentImage = ref('')

function openLightbox(src) {
  currentImage.value = src
  lightbox.value     = true
}

const formattedBirthday = computed(() => {
  const b = props.user.birthday
  if (!b) return ''
  const d = new Date(b)
  return d.toLocaleDateString(undefined, {
    day:   '2-digit',
    month: 'short',
    year:  'numeric'
  })
})

const formattedLastConnect = computed(() => {
  const lc = props.user.last_connect
  if (!lc) return ''
  const d = new Date(lc)
  return d.toLocaleString(undefined, {
    day:    '2-digit',
    month:  'short',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit'
  })
})
</script>

<style scoped>
.clickable-thumb {
  max-width: 100px;
  max-height: 100px;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s ease-in-out;
}
.clickable-thumb:hover {
  transform: scale(1.05);
}

/* Center the v-dialog overlay */
:deep(.v-overlay__content) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

/* Lightbox styling */
.lightbox-card {
  background: rgba(0, 0, 0, 0.9);
  color: #fff;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.lightbox-content {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0;
}

/* Ensure the image always fits in the viewport */
.lightbox-image {
  max-width: 90vw !important;
  max-height: 90vh !important;
  width: auto !important;
  height: auto !important;
}
</style>
