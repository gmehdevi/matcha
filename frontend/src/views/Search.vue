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
      <v-card class="pa-4 responsive-card" elevation="2">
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
                  <v-select
                    v-model="filters.sortBy"
                    label="Sort by"
                    :items="sortByDto"
                    thumb-label
                  />
                  <v-select
                    v-model="filters.order"
                    label="Order"
                    :items="['asc','desc']"
                    thumb-label
                  />
                </v-col>
                <v-col cols="12" class="d-flex ga-4">
                  <v-select
                    v-model="filters.genderIdent"
                    label="Gender"
                    :items="genderOpts"
                    thumb-label
                  />
                  <v-select
                    v-model="filters.genderPref"
                    label="Seeking"
                    :items="genderOpts"
                    thumb-label
                  />
                </v-col>
                <v-col cols="12" class="d-flex ga-4">
                  <v-select
                    v-model="filters.relationByMe"
                    label="I have __ them"
                    :items="relationOpts"
                    thumb-label
                  />
                  <v-select
                    v-model="filters.relationToMe"
                    label="They have __ me"
                    :items="relationOpts"
                    thumb-label
                  />
                </v-col>
                <v-col cols="12">
                  <v-combobox
                    v-model="hashedTags"
                    :items="mergedTags"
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

        <!-- Results table -->
        <v-data-table
          :headers="getHeaders(filters.sortBy)"
          :items="displayedResults"
          :sort-by.sync="sortBy"
          :sort-desc.sync="sortDesc"
          single-sort
          must-sort
          hide-default-footer
          class="elevation-1 search-table"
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

        <div class="pagination-row">
          <v-btn
            variant="text"
            density="comfortable"
            :disabled="page <= 1 || loading"
            @click="jumpPage(-1)"
          >
            Prev
          </v-btn>
          <v-chip color="primary" variant="tonal">Page {{ page }}</v-chip>
          <v-btn
            variant="text"
            density="comfortable"
            :disabled="!hasNextPage || loading"
            @click="jumpPage(1)"
          >
            Next
          </v-btn>
          <v-chip
            v-if="hasNextPage"
            color="green"
            variant="outlined"
          >
            More results
          </v-chip>
          <v-chip
            v-else
            color="grey"
            variant="text"
          >
            End
          </v-chip>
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
import { useTags } from '../composables/useTags'

const router       = useRouter()
const API_BASE     = import.meta.env.VITE_API_URL
const itemsPerPage = 10
const apiPageLimit = itemsPerPage + 1 // fetch one extra to detect next page

// Loading and current user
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
const targetPage = ref(1)
const hasNextPage = ref(false)

// Filters
const filters = reactive({
  age:          [18,99],
  fame:         [0,100],
  distance:     500,
  anyDistance:  true,
  tags:         [],
  sortBy:       'matchScore',
  order:        'desc',
  genderIdent:  'any',
  genderPref:   'any',
  relationToMe: 'any',
  relationByMe: 'any',
})

// Computed to ensure each tag starts with '#'
const hashedTags = computed({
  get() {
    return filters.tags
  },
  set(vals) {
    filters.tags = vals.map(v => {
      const raw = v.trim()
      return raw.startsWith('#') ? raw : `#${raw}`
    })
  }
})

// Search results
const searchResults = ref([])
const tagSuggestions = ref([])
const { tags, loadTags } = useTags()
const mergedTags = computed(() => {
  const all = [...(tagSuggestions.value || []), ...(filters.tags || [])]
  const normalized = all.map(t => (t.startsWith('#') ? t : `#${t}`))
  return Array.from(new Set(normalized))
})

// Sorting config
const sortBy   = ref(['distance'])
const sortDesc = ref([false])
const sortMap  = {
  fame: 'Fame',
  matchScore: 'Match score',
  distance: 'Distance',
  age: 'Age',
  numTagsMatched: 'Shared interests'
}
const sortByDto    = ["fame","matchScore","distance","age","numTagsMatched"]
const genderOpts   = ['any','other','male','female']
const relationOpts = ['any','viewed','liked','unliked','unseen','undecided']

// Table headers generator
function getHeaders(sortBy) {
  return [
    { title: sortMap[sortBy],    value: 'sortValue', sortable: false },
    { title: 'Name',             value: 'name',      sortable: false },
    { title: 'Interests',        value: 'interests', sortable: false },
  ]
}

const displayedResults = computed(() => searchResults.value)

// Modal
const showModal    = ref(false)
const singleUserId = ref(null)

function openProfile(item) {
  const id = item.item?.auth_user_id ?? item.id
  singleUserId.value = String(id)
  showModal.value    = true
}
function closeModal() {
  showModal.value    = false
  singleUserId.value = null
}
function refreshAll() {
  if (tab.value === 'search') performSearch()
}

// Transform user for display
function computeAge(birthday) {
  if (!birthday) return null
  return Math.floor((Date.now() - new Date(birthday).getTime()) /
    (1000*60*60*24*365.25))
}

function transformSortableValue(u) {
  switch (filters.sortBy) {
    case "fame":
      return Math.round((u.fame_rating ?? 0) * 100)
    case "matchScore":
      return u.match_score != null ? Math.round(u.match_score) : null
    case "distance":
      return u.distance_km != null ? Math.round(u.distance_km) : null
    case "age":
      return computeAge(u.birthday)
    case "numTagsMatched":
      return u.interest_score
  }
  return "-"
}

function transformUser(u) {
  return {
    name:        `${u.first_name} ${u.last_name}`,
    auth_user_id: u.auth_user_id,
    interests:   u.interests,
    sortValue:   transformSortableValue(u),
  }
}

// Load current user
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

// Navigate to profile editor
function goToProfile() {
  router.push({ name: 'Profile' })
}

// Perform search
async function performSearch(resetPage = true) {
  if (resetPage) {
    page.value = 1
    targetPage.value = 1
  }
  const params = {
    page:         page.value,
    limit:        apiPageLimit,
    minAge:       filters.age[0],
    maxAge:       filters.age[1],
    minFame:      filters.fame[0] / 100,
    maxFame:      filters.fame[1] / 100,
    distance:     filters.anyDistance ? undefined : filters.distance,
    interests:    filters.tags.length ? filters.tags.join(',') : undefined,
    sortBy:       filters.sortBy,
    order:        filters.order,
    genderPref:   filters.genderPref === 'any' ? undefined : filters.genderPref,
    genderIdent:  filters.genderIdent === 'any' ? undefined : filters.genderIdent,
    relationToMe: filters.relationToMe === 'any' ? undefined : filters.relationToMe,
    relationByMe: filters.relationByMe === 'any' ? undefined : filters.relationByMe,
  }

  try {
    // fetch current page
    const { data } = await axios.get(
      `${API_BASE}/users`,
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params
      }
    )
    const len = Array.isArray(data) ? data.length : 0
    const trimmed = len > itemsPerPage ? data.slice(0, itemsPerPage) : data
    searchResults.value = trimmed.map(transformUser)

    // probe next page to determine hasNextPage
    const nextParams = { ...params, page: page.value + 1 }
    const { data: nextData } = await axios.get(
      `${API_BASE}/users`,
      {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: nextParams
      }
    )
    hasNextPage.value = Array.isArray(nextData) && nextData.length > 0
  } catch {
    hasNextPage.value = false
    searchResults.value = []
  }
}

function jumpPage(delta) {
  const next = Math.max(1, Math.min(1000, page.value + delta))
  if (next === page.value) return
  page.value = next
  performSearch(false)
}

function applyTargetPage() {
  const desired = Number.isFinite(targetPage.value)
    ? Math.min(1000, Math.max(1, targetPage.value))
    : page.value
  targetPage.value = desired
  if (desired === page.value) {
    performSearch(false)
    return
  }
  page.value = desired
  performSearch(false)
}

// Lifecycle
onMounted(async () => {
  await loadUser()
  if (profileComplete.value) {
    await performSearch()
  }
  await loadTags()
  tagSuggestions.value = tags.value
})

watch([tab, page, sortBy, sortDesc], ([newTab]) => {
  if (!profileComplete.value) return
  if (newTab === 'search') performSearch(false)
})
</script>

<style scoped>
.full-width { width: 100%; }
.search-wrapper, .home-card, .loading-state {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}
.no-break :deep(.v-label) { white-space: nowrap; }
.ml-4 { margin-left: 16px !important; }
.ga-4 { gap: 16px; }
.responsive-card {
  width: min(1100px, 100%);
  margin: 0 auto;
}
.pagination-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 12px;
}
.search-table {
  width: 100%;
  overflow-x: auto;
}
</style>
