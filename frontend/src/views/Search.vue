<!-- src/views/Search.vue -->
<template>
  <v-container x-small fluid class="pa-0 search-container">
    <!-- Loading state -->
    <div v-if="loading" class="loading-state">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <!-- Prompt to complete profile -->
    <div v-else-if="!profileComplete" class="home-card">
      <v-card class="pa-4">
        <v-card-title>Complete Your Profile</v-card-title>
        <v-card-text>
          You need to fill out your profile before using search. Please complete all required fields.
        </v-card-text>
        <v-card-actions>
          <v-btn color="primary" @click="goToProfile">Complete Profile</v-btn>
        </v-card-actions>
      </v-card>
    </div>

    <!-- Search interface -->
    <div v-else class="search-wrapper">
      <v-card class="pa-4" max-width="800" mx-auto>
        <v-tabs v-model="tab" background-color="primary" dark grow>
          <v-tab value="search">Search</v-tab>
          <v-tab value="viewed">Viewed Me</v-tab>
          <v-tab value="liked">Liked Me</v-tab>
        </v-tabs>

        <!-- Filters -->
        <template v-if="tab === 'search'">
          <v-divider class="mb-4" />
          <v-card-text>
            <v-form @submit.prevent="performSearch">
              <v-row dense>
                <v-col cols="12">
                  <v-range-slider
                    v-model="filters.age"
                    :min="18" :max="99"
                    step="1"
                    label="Age Range"
                    thumb-label
                    class="full-width"
                  />
                </v-col>
                <v-col cols="12">
                  <v-range-slider
                    v-model="filters.fame"
                    :min="0" :max="100"
                    step="1"
                    label="Fame Rating"
                    thumb-label
                    class="full-width"
                  />
                </v-col>
                <v-col cols="12" class="d-flex align-center">
                  <v-slider
                    v-model="filters.distance"
                    :min="0" :max="500"
                    step="1"
                    label="Max Distance"
                    thumb-label
                    :disabled="filters.anyDistance"
                    class="full-width"
                  />
                  <v-checkbox
                    v-model="filters.anyDistance"
                    label="Any"
                    class="ml-4 no-break"
                  />
                </v-col>
                <v-col cols="12" class="d-flex ga-4">
                  <v-select thumb-label v-model="filters.sortBy" label="Sort by" :items="sortByDto"/>
                  <v-select thumb-label v-model="filters.order"  label="Order" :items="['asc', 'desc']"/>
                  <v-number-input thumb-label v-model="filters.page" label="Page" :min="1" :max="1000" />
                </v-col>
                <v-col cols="12" class="d-flex ga-4">
                  <v-select thumb-label v-model="filters.genderIdent" label="Gender" :items="genderOpts" />
                  <v-select thumb-label v-model="filters.genderPref" label="Seeking" :items="genderOpts" />
                </v-col>
                <v-col cols="12" class="d-flex ga-4">
                  <v-select thumb-label v-model="filters.relationByMe" label="I have __ them" :items="relationOpts" />
                  <v-select thumb-label v-model="filters.relationToMe" label="They have __ me" :items="relationOpts" />
                </v-col>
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
        </template>

        <!-- Results table -->
        <v-data-table
          :headers="getHeaders(filters.sortBy)"
          :items="displayedResults"
          :sort-by.sync="sortBy"
          :sort-desc.sync="sortDesc"
          single-sort
          must-sort
          class="elevation-1"
          :items-per-page="itemsPerPage"
          :page.sync="page"
          @click:row="(_, row) => openProfile(row)"
        >
          <template #item.sortValue="{ item }">{{ item.sortValue }}</template>
          <template #item.name="{ item }">{{ item.name }}</template>
          <template #item.interests="{ item }">
            <v-chip
              v-for="tag in item.interests"
              :key="tag"
              small
              class="ma-1"
            >{{ tag }}</v-chip>
          </template>
        </v-data-table>

        <div v-if="!displayedResults.length" class="text-center pa-4">
          No profiles found.
        </div>
      </v-card>
    </div>

    <!-- Single-user modal -->
    <v-dialog
      v-model="showModal"
      fullscreen
      hide-overlay
      transition="dialog-bottom-transition"
    >
      <UserModal
        v-if="singleUserId"
        :id="singleUserId"
        @close="closeModal"
        @action="refreshAll"
      />
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { authStore } from '../store/auth'
import UserModal from '../components/UserModal.vue'

const router       = useRouter()
const API_BASE     = import.meta.env.VITE_API_URL
const itemsPerPage = 10

// Current user & loading
const loading = ref(false)
const user    = ref(null)

const profileComplete = computed(() => {
  if (!user.value) return false
  const { first_name, last_name, gender, preference, interests, profile } = user.value
  return (
    first_name &&
    last_name &&
    gender &&
    preference &&
    Array.isArray(interests) && interests.length > 0 &&
    profile
  )
})

// Tabs & pagination
const tab  = ref('search')
const page = ref(1)

// Filters
const filters = reactive({
  age:         [18, 99],
  fame:        [0, 100],
  distance:    100,
  anyDistance: false,
  tags:        [],
  sortBy:      'matchScore',
  order:       'desc',
  genderIdent: 'any',
  genderPref:  'any',
  relationToMe: 'any',
  relationByMe: 'any',
  page:         1,
})

// Results
const searchResults = ref([])
const viewedResults = ref([])
const likedResults  = ref([])

// Sorting
const sortBy   = ref(['distance'])
const sortDesc = ref([false])
const sortMap = { fame: 'Fame', matchScore: 'Match score', distance: 'Distance', age: "Age", numTagsMatched: "Shared interests" };
const sortByDto = ["fame", "matchScore", "distance", "age", "numTagsMatched"];
const genderOpts = ['any', 'other', 'male', 'female'];
const relationOpts = ['any', 'viewed', 'liked', 'unliked', 'unseen', 'undecided'];

// Table headers
function getHeaders(sortBy) {
    return [
    { title: sortMap[sortBy], value: 'sortValue',  sortable: false },
    { title: 'Name',      value: 'name',       sortable: false },
    { title: 'Interests', value: 'interests',  sortable: false },
  ];
}

const displayedResults = computed(() => {
  if (tab.value === 'viewed') return viewedResults.value
  if (tab.value === 'liked')  return likedResults.value
  return searchResults.value
})

// Modal state
const showModal    = ref(false)
const singleUserId = ref(null)

function openProfile(item) {
  const id = item.item.auth_user_id ?? item.id
  singleUserId.value = String(id)
  showModal.value    = true
}

function closeModal() {
  showModal.value    = false
  singleUserId.value = null
}

function refreshAll() {
  if (tab.value === 'search')      performSearch()
  else if (tab.value === 'viewed') fetchViewed()
  else if (tab.value === 'liked')  fetchLiked()
}

function computeAge(birthday) {
  if (!birthday) return null
  return Math.floor((Date.now() - new Date(birthday).getTime())
    / (1000*60*60*24*365.25))
}

function transformUser(u) {
  return {
    name:     `${u.first_name} ${u.last_name}`,
    auth_user_id: u.auth_user_id,
    interests: u.interests,
    sortValue: transformSortableValue(u),
  }
}

function transformSortableValue(u) {
  switch (filters.sortBy) {
    case "fame": return Math.round((u.fame_rating ?? 0) * 100)
    case "matchScore": return u.match_score != undefined ? Math.round(u.match_score) : undefined;
    case "distance": u.distance_km != null ? Math.round(u.distance_km) : null;
    case "age" : return computeAge(u.birthday);
    case "numTagsMatched": return u.interest_score;
  }
  return "-"
}

async function loadUser() {
  if (!authStore.token) return
  loading.value = true
  try {
    const { data } = await axios.get(
      `${API_BASE}/auth/me`,
      { headers: { Authorization: `Bearer ${authStore.token}` } }
    )
    user.value = data
  } catch {
    authStore.removeToken()
    router.replace({ name: 'Home' })
  } finally {
    loading.value = false
  }
}

function goToProfile() {
  router.push({ name: 'Profile' })
}

async function performSearch() {
  const params = {
    page:      filters.page,
    minAge:    filters.age[0],
    maxAge:    filters.age[1],
    minFame:   filters.fame[0] / 100,
    maxFame:   filters.fame[1] / 100,
    distance:  filters.anyDistance ? undefined : filters.distance,
    interests: filters.tags.length ? filters.tags.join(',') : undefined,
    sortBy:    filters.sortBy,
    order:     filters.order,
    genderPref: filters.genderPref === 'any' ? undefined : filters.genderPref,
    genderIdent: filters.genderIdent === 'any' ? undefined : filters.genderIdent,
    relationToMe: filters.relationToMe === 'any' ? undefined : filters.relationToMe,
    relationByMe: filters.relationByMe === 'any' ? undefined : filters.relationByMe,
  } 
  try {
    const { data } = await axios.get(`${API_BASE}/users`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params
    })
    searchResults.value = data.map(transformUser)
  } catch {
    searchResults.value = []
  }
}

async function fetchViewed() {
  try {
    const { data } = await axios.get(`${API_BASE}/users`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: { relationToMe: 'viewed', page: page.value }
    })
    viewedResults.value = data.map(transformUser)
  } catch {
    viewedResults.value = []
  }
}

async function fetchLiked() {
  try {
    const { data } = await axios.get(`${API_BASE}/users`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: { relationToMe: 'liked', page: page.value }
    })
    likedResults.value = data.map(transformUser)
  } catch {
    likedResults.value = []
  }
}

onMounted(async () => {
  await loadUser()
  if (profileComplete.value) {
    await performSearch()
  }
})

watch(
  [tab, page, sortBy, sortDesc],
  ([newTab]) => {
    if (!profileComplete.value) return
    if (newTab === 'search')      performSearch()
    else if (newTab === 'viewed') fetchViewed()
    else if (newTab === 'liked')  fetchLiked()
  }
)
</script>

<style scoped>
.full-width { width: 100%; }
.search-wrapper, .home-card, .loading-state {
  display: flex; justify-content: center; padding: 24px 0;
}
.no-break :deep(.v-label) { white-space: nowrap; }
.ml-4 { margin-left: 16px !important; }
</style>
