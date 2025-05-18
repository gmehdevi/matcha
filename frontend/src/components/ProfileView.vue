<template>
  <v-list two-line>
    <!-- Bio -->
    <v-list-item v-if="user.bio">
      <v-list-item-content>
        <v-list-item-title>Bio</v-list-item-title>
        <v-list-item-subtitle>{{ user.bio }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- First Name -->
    <v-list-item>
      <v-list-item-content>
        <v-list-item-title>First Name</v-list-item-title>
        <v-list-item-subtitle>{{ user.first_name }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Last Name -->
    <v-list-item>
      <v-list-item-content>
        <v-list-item-title>Last Name</v-list-item-title>
        <v-list-item-subtitle>{{ user.last_name }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Birthday -->
    <v-list-item v-if="user.birthday">
      <v-list-item-content>
        <v-list-item-title>Birthday</v-list-item-title>
        <v-list-item-subtitle>{{ formattedBirthday }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Gender -->
    <v-list-item v-if="user.gender">
      <v-list-item-content>
        <v-list-item-title>Gender</v-list-item-title>
        <v-list-item-subtitle>{{ user.gender }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Preference -->
    <v-list-item v-if="user.preference">
      <v-list-item-content>
        <v-list-item-title>Preference</v-list-item-title>
        <v-list-item-subtitle>{{ user.preference }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>
    
    <!-- Interests -->
    <v-list-item v-if="user.interests.length">
      <v-list-item-content>
        <v-list-item-title>Interests</v-list-item-title>
        <v-list-item-subtitle>
          <v-chip-group multiple>
            <v-chip v-for="tag in user.interests" :key="tag">{{ tag }}</v-chip>
          </v-chip-group>
        </v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Profile Picture -->
    <v-list-item v-if="user.profile">
      <v-list-item-content>
        <v-list-item-title>Profile Picture</v-list-item-title>
        <v-list-item-subtitle>
          <img
            :src="user.profile"
            alt="Profile"
            style="max-width:100px; border-radius:8px;"
          />
        </v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <!-- Additional Pictures -->
    <v-list-item v-if="user.pictures.length">
      <v-list-item-content>
        <v-list-item-title>Additional Pictures</v-list-item-title>
        <v-list-item-subtitle>
          <div class="d-flex flex-wrap">
            <img
              v-for="(pic, idx) in user.pictures"
              :key="idx"
              :src="pic"
              alt="Pic"
              style="width:80px; height:80px; object-fit:cover; margin:4px; border-radius:8px;"
            />
          </div>
        </v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <v-list-item v-if="user.location">
      <v-list-item-content>
        <v-list-item-title>Location</v-list-item-title>
        <v-list-item-subtitle>✔️</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>

    <v-list-item v-if="user.last_connect">
      <v-list-item-content>
        <v-list-item-title>Last Connected</v-list-item-title>
        <v-list-item-subtitle>{{ user.last_connect }}</v-list-item-subtitle>
      </v-list-item-content>
    </v-list-item>
  </v-list>

</template>

<script setup>
import { computed } from 'vue'

// accept the `user` prop
const props = defineProps({
  user: { type: Object, required: true }
})

// compute our nice DD MMM YYYY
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
</script>
