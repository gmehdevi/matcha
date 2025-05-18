<template>
  <v-container fluid class="pa-0 search-container">
    <div class="search-wrapper">
      <v-card class="pa-4" max-width="800" mx-auto>
        <v-tabs v-model="tab" background-color="primary" dark grow>
          <v-tab value="search">Search</v-tab>
          <v-tab value="viewed">Viewed Me</v-tab>
          <v-tab value="liked">Liked Me</v-tab>
        </v-tabs>

        <template v-if="tab === 'search'">
          <v-divider class="mb-4" />

          <v-tabs-items v-model="tab">
            <v-tab-item value="search">
              <v-card-text>
                <v-form @submit.prevent="performSearch">
                  <v-row dense>
                    <!-- Age -->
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

                    <!-- Fame -->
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

                    <!-- Distance -->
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

                    <!-- Submit -->
                    <v-col cols="12" class="text-right">
                      <v-btn type="submit" color="primary">Search</v-btn>
                    </v-col>
                  </v-row>
                </v-form>
              </v-card-text>
            </v-tab-item>
          </v-tabs-items>

          <v-divider class="my-4" />
        </template>

        <!-- SHARED TABLE -->
        <v-data-table
          :headers="headers"
          :items="displayedResults"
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

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import axios from 'axios'
import { authStore } from '../store/auth'
import fakeUsers from '../fakeUsers.json'

const API_BASE = import.meta.env.VITE_API_URL

// State
const tab = ref('search')
const filters = reactive({
  age: [18, 60],
  fame: [0, 100],
  distance: 100,
  anyDistance: false,
  tags: [],
})
const searchResults = ref([])
const viewedResults = ref([])
const likedResults  = ref([])
const sortBy   = ref(['age'])
const sortDesc = ref([false])

const headers = [
  { text: 'Name',          value: 'name',       sortable: true, title: 'Name'     },
  { text: 'Age',           value: 'age',        sortable: true, title: 'Age'      },
  { text: 'Fame',          value: 'fameRating', sortable: true, title: 'Rating'   },
  { text: 'Distance (km)', value: 'distance',   sortable: true, title: 'Distance' },
  { text: 'Interests',     value: 'interests',  sortable: false, title: ''         },
]

const displayedResults = computed(() => {
  if (tab.value === 'viewed') return viewedResults.value
  if (tab.value === 'liked')  return likedResults.value
  return searchResults.value
})

// Helpers
function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
function mapUsers(list) {
  return list.map(u => ({
    ...u,
    name:       `${u.first_name} ${u.last_name}`,
    age:        randomBetween(18, 60),
    fameRating: randomBetween(0, 100),
    distance:   randomBetween(1, 500),
  }))
}

// Actions
async function performSearch() {
  const params = {
    minAge:   filters.age[0],
    maxAge:   filters.age[1],
    minFame:  filters.fame[0],
    maxFame:  filters.fame[1],
    distance: filters.anyDistance ? -1 : filters.distance,
  }
  if (filters.tags.length) {
    params.interests = filters.tags.join(',')
  }

  try {
    const { data } = await axios.get(
      `${API_BASE}/users`,
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params
      }
    )
    searchResults.value = mapUsers(data)
  } catch {
    // fallback to in-browser filter
    searchResults.value = mapUsers(fakeUsers).filter(u => {
      const okAge  = u.age        >= filters.age[0]  && u.age        <= filters.age[1]
      const okFame = u.fameRating >= filters.fame[0] && u.fameRating <= filters.fame[1]
      const okDist = filters.anyDistance || u.distance <= filters.distance
      const okTags = !filters.tags.length || filters.tags.every(t => u.interests.includes(t))
      return okAge && okFame && okDist && okTags
    })
  }
}

async function fetchViewed() {
  try {
    const { data } = await axios.get(
      `${API_BASE}/relations/viewedMe`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    viewedResults.value = mapUsers(data)
  } catch {
    viewedResults.value = mapUsers(fakeUsers)
  }
}

async function fetchLiked() {
  try {
    const { data } = await axios.get(
      `${API_BASE}/relations/likedMe`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    likedResults.value = mapUsers(data)
  } catch {
    likedResults.value = mapUsers(fakeUsers)
  }
}

// Initial load & watchers
performSearch()
watch(tab, newTab => {
  if (newTab === 'viewed' && !viewedResults.value.length) fetchViewed()
  if (newTab === 'liked'  && !likedResults.value.length)  fetchLiked()
})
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
.ml-4 :deep(.v-label) {/* make “Any” label not break */


  white-space: nowrap;
}
</style>
