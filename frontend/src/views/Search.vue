<!-- src/views/Search.vue -->
<template>
  <v-container fluid class="pa-0 search-container">
    <div class="search-wrapper">
      <v-card class="pa-4" max-width="800">
        <v-card-title>Advanced Search</v-card-title>
        <v-card-text>
          <v-form @submit.prevent="performSearch">
            <v-row dense>
              <v-col cols="12">
                <v-range-slider
                  v-model="filters.age"
                  :min="18"
                  :max="60"
                  step="1"
                  label="Age Range"
                  thumb-label
                  class="full-width"
                />
              </v-col>

              <v-col cols="12">
                <v-range-slider
                  v-model="filters.fame"
                  :min="0"
                  :max="100"
                  step="1"
                  label="Fame Rating"
                  thumb-label
                  class="full-width"
                />
              </v-col>

              <v-col cols="12" class="d-flex align-center">
                <v-slider
                  v-model="filters.distance"
                  :min="0"
                  :max="500"
                  step="1"
                  label="Max Distance (km)"
                  thumb-label
                  :disabled="filters.anyDistance"
                  class="full-width"
                />
                <v-checkbox
                  v-model="filters.anyDistance"
                  label="Any"
                  class="ml-4"
                />
              </v-col>

              <!-- Interests -->
              <v-col cols="12">
                <v-combobox
                  v-model="filters.tags"
                  multiple
                  chips
                  clearable
                  label="Interests"
                  placeholder="Type and press enter"
                  class="full-width"
                />
              </v-col>

              <v-col cols="12" class="text-right">
                <v-btn type="submit" color="primary">Search</v-btn>
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>

        <v-divider class="my-4" />

        <v-data-table
          :headers="headers"
          :items="results"
          :sort-by.sync="sortBy"
          :sort-desc.sync="sortDesc"
          single-sort
          :must-sort="true"
          class="elevation-1"
          :items-per-page="10"
        >
          <template #item.name="{ item }">
            {{ item.name }}
          </template>
          <template #item.interests="{ item }">
            <v-chip v-for="tag in item.interests" :key="tag" small class="ma-1">
              {{ tag }}
            </v-chip>
          </template>
        </v-data-table>
      </v-card>
    </div>
  </v-container>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import fakeUsers from '../fakeUsers.json'
import { authStore } from '../store/auth'
import axios from 'axios'

interface User {
  first_name: string
  last_name: string
  interests: string[]
  name?: string
  age?: number
  fameRating?: number
  distance?: number
}

type Header = { text: string; value: string; sortable: boolean; title: string }

const filters = reactive({
  age: [18, 60] as [number, number],
  fame: [0, 100] as [number, number],
  distance: 100,
  anyDistance: false,
  tags: [] as string[],
})

const allUsers = ref<User[]>([])
const results = ref<User[]>([])

const sortBy = ref<string[]>(['age'])
const sortDesc = ref<boolean[]>([false])

const headers: Header[] = [
  { text: 'Name',          value: 'name',       sortable: true, title: 'Name'     },
  { text: 'Age',           value: 'age',        sortable: true, title: 'Age'      },
  { text: 'Fame',          value: 'fameRating', sortable: true, title: 'Rating'   },
  { text: 'Distance (km)', value: 'distance',   sortable: true, title: 'Distance' },
  { text: 'Interests',     value: 'interests',  sortable: false,title: ''         },
]

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function mapUsers(list: any[]) {
  allUsers.value = list.map(u => ({
    ...u,
    name:       `${u.first_name} ${u.last_name}`,
    age:        randomBetween(18, 60),
    fameRating: randomBetween(0, 100),
    distance:   randomBetween(1, 500),
  }))
  results.value = [...allUsers.value]
}

onMounted(() => {
  axios.get(`${import.meta.env.VITE_API_URL}/users`, {
    headers: { Authorization: `Bearer ${authStore.token}` }
  })
    .then(r => mapUsers(r.data))
    .catch(() => {
      console.warn('Falling back to fake users')
      mapUsers(fakeUsers)
    })
})

function performSearch() {
  results.value = allUsers.value.filter(u => {
    const okAge  = u.age!        >= filters.age[0]     && u.age!        <= filters.age[1]
    const okFame = u.fameRating! >= filters.fame[0]    && u.fameRating! <= filters.fame[1]
    const okDist = filters.anyDistance || u.distance! <= filters.distance
    const okTags = !filters.tags.length || filters.tags.every(t => u.interests.includes(t))
    return okAge && okFame && okDist && okTags
  })
}
</script>

<style scoped>
.full-width {
  width: 100%;
}

.search-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
}

.ml-4 :deep(.v-label) {
  white-space: nowrap;
}


</style>
