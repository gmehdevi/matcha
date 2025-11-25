<template>
  <v-container fluid class="pa-0 chat-container">
    <v-alert
      v-if="errorMessage"
      type="error"
      density="compact"
      class="ma-2"
    >
      {{ errorMessage }}
    </v-alert>

    <v-row no-gutters class="fill-height">
      <!-- Matches List -->
      <v-col cols="12" md="4" class="conversation-list pa-2">
        <v-card flat class="fill-height">
          <v-list two-line>
            <v-list-subheader>Matches</v-list-subheader>
            <v-divider />
            <v-list-item
              v-for="conv in conversations"
              :key="conv.conversationId"
              :class="{ active: conv.conversationId === activeConversation?.conversationId }"
              @click="selectConversation(conv)"
            >
              <template #prepend>
                <v-avatar>
                  <secure-image :src="conv.profile" />
                </v-avatar>
              </template>
              <v-list-item-title class="d-flex align-center">
                <span>{{ conv.withUserName }}</span>
                <span
                  v-if="connectionStatus(conv)"
                  class="status-pill"
                  :class="{ online: conv.isOnline }"
                >
                  {{ connectionStatus(conv) }}
                </span>
                <span v-if="conv.hasUnread" class="unread-dot" />
              </v-list-item-title>
              <v-list-item-subtitle>{{ conv.lastMessage }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>

      <!-- Chat Window -->
      <v-col cols="12" md="8" class="chat-window pa-2 d-flex flex-column">
        <v-card flat class="flex-grow-1 d-flex flex-column">
          <v-card-title>
            <v-avatar class="mr-2">
              <secure-image :src="activeConversation?.profile" />
            </v-avatar>
            <div class="d-flex flex-column">
              <span
                v-if="activeConversation"
                class="conversation-title"
                @click="openUserModal"
              >
                {{ activeConversation.withUserName }}
              </span>
              <span v-else>No conversation selected</span>
              <small
                v-if="activeConversation && connectionStatus(activeConversation)"
                class="status-line"
                :class="{ online: activeConversation.isOnline }"
              >
                {{ connectionStatus(activeConversation) }}
              </small>
            </div>
          </v-card-title>
          <v-divider />

          <v-card-text class="messages-wrapper flex-grow-1">
            <div
              ref="messagesContainer"
              class="messages flex-grow-1 overflow-y-auto"
            >
              <div
                v-for="msg in messages"
                :key="msg.id"
                :class="['message', msg.fromMe ? 'me' : 'them']"
              >
                <strong v-if="!msg.fromMe">{{ activeConversation.withUserName }}:</strong>
                <span>{{ msg.text }}</span>
                <small class="timestamp">{{ formatTime(msg.timestamp) }}</small>
              </div>
              <div ref="bottomAnchor" class="scroll-anchor"></div>
            </div>
          </v-card-text>
          <v-divider />

          <v-card-actions class="pa-2">
            <v-text-field
              v-model="draft"
              placeholder="Type a message"
              @keydown.enter="sendMessage"
              class="flex-grow-1"
              dense
              hide-details
            />
            <v-btn icon color="primary" @click="sendMessage">
              <v-icon>mdi-send</v-icon>
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <!-- User Modal -->
    <v-dialog v-model="showUserModal" class="user-modal" persistent>
      <UserModal
        v-if="activeConversation"
        :id="activeConversation.conversationId"
        :can-like="canLikeOthers"
        @close="showUserModal = false"
        @action="handleUserAction"
      />
    </v-dialog>
  </v-container>
</template>

<script setup>
import { computed, ref, onMounted, nextTick, onBeforeUnmount, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import socket, { connectSocket } from '../services/socket.js'
import { authStore } from '../store/auth'
import { chatStore } from '../store/chatStore'
import UserModal from '../components/UserModal.vue'
import SecureImage from '../components/SecureImage.vue'
import {
  VContainer, VRow, VCol, VCard, VList, VListItem,
  VListSubheader, VListItemTitle, VListItemSubtitle,
  VAvatar, VDivider, VCardTitle, VCardText,
  VCardActions, VTextField, VBtn, VIcon, VDialog, VAlert
} from 'vuetify/components'

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const router = useRouter()

// reactive state
const myUserId           = ref(null)
const conversations      = ref([])
const activeConversation = ref(null)
const messages           = ref([])
const draft              = ref('')
const showUserModal      = ref(false)
const errorMessage       = ref('')
const myProfile          = ref(null)
const socketReady        = ref(socket.connected)

// ref to the scrollable message container (Vuetify component)
const messagesContainer  = ref(null)
const bottomAnchor       = ref(null)
const canLikeOthers = computed(() => Boolean(myProfile.value?.profile))

// clear activeConversationId and remove socket listener when leaving this component
onBeforeUnmount(() => {
  chatStore.activeConversationId.value = null
  socket.off('new_message', handleNewMessage)
})

// friendly time formatter
function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour:   '2-digit',
    minute: '2-digit',
  })
}

// scroll helper using the Vuetify component's $el
async function scrollToBottom() {
  await nextTick()
  const anchor = bottomAnchor.value
  const container = messagesContainer.value
  if (!anchor || !container) return

  requestAnimationFrame(() => {
    anchor.scrollIntoView({ behavior: 'auto', block: 'end' })
  })
}

function formatLastSeen(ts) {
  if (!ts) return ""
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleString(undefined, {
    day:    '2-digit',
    month:  'short',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit'
  })
}

function connectionStatus(conv) {
  if (!conv) return ''
  if (socketReady.value && conv.isOnline) return 'Online'
  const lastSeen = formatLastSeen(conv.lastConnect)
  return lastSeen ? `Last seen ${lastSeen}` : ''
}

function setError(message) {
  errorMessage.value = message
}

function clearError() {
  errorMessage.value = ''
}

// ① Fetch the current user’s ID
async function loadMe() {
  try {
    const { data } = await axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    myUserId.value = data.auth_user_id ?? data.id
    myProfile.value = data
  } catch (err) {
    setError('Session expired, please sign in again.')
    authStore.removeToken()
    router.replace({ name: 'Home' })
  }
}

// ② Load your matches list + per-user profile
async function loadMatches() {
  clearError()
  try {
    const { data: matches } = await axios.get(`${API}/matches`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    conversations.value = await Promise.all(matches.map(async m => {
      const { data: user } = await axios.get(`${API}/users/${m.auth_user_id}`, {
        headers: { Authorization: `Bearer ${authStore.token}` }
      })
      return {
        conversationId: m.auth_user_id,
        withUserName:   user.first_name,
        profile:        user.profile,
        lastMessage:    '',
        hasUnread:      false,
        isOnline:       Boolean(user.is_connected),
        lastConnect:    user.last_connect || ''
      }
    }))
    // auto-open first
    if (conversations.value.length) {
      await selectConversation(conversations.value[0])
    }
  } catch (e) {
    setError('Could not load your matches.')
  }
}

// ③ Fetch the full chat history when you click a conversation
async function selectConversation(conv) {
  if (!conv) return
  chatStore.activeConversationId.value = conv.conversationId

  activeConversation.value = conv
  messages.value = []
  clearError()

  try {
    let page = 1
    const all = []

    while (true) {
      const { data } = await axios.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: {
          kind: 'chat_message',
          from: conv.conversationId,
          page,
        }
      })
      if (!data.length) break
      all.push(...data)
      page++
    }

    messages.value = all
      .sort((a, b) => new Date(a.created_on) - new Date(b.created_on))
      .map(m => ({
        id:        m.message_id,
        text:      m.content,
        timestamp: m.created_on,
        fromMe:    m.by_user_id === myUserId.value
      }))

    if (messages.value.length) {
      const latest = messages.value.at(-1)
      conv.lastMessage = latest.text
      await nextTick()
      scrollToBottom()
    }
  } catch (e) {
    setError('Could not load this conversation.')
  }
}

// ④ Send a new chat message (HTTP) + local echo
function sendMessage() {
  const conv = activeConversation.value
  const text = draft.value.trim()
  if (!conv || !text) return
  clearError()

  axios.post(
    `${API}/chat`,
    { recipientId: conv.conversationId, message: text },
    { headers: { Authorization: `Bearer ${authStore.token}` } }
  )
  .then(async () => {
    const now = new Date().toISOString()
    messages.value.push({
      id:        `local-${now}`,
      text,
      timestamp: now,
      fromMe:    true
    })
    conv.lastMessage = text
    draft.value = ''
    await nextTick()
    scrollToBottom()
  })
  .catch(() => setError('Message failed to send. Please retry.'))
}

// fetch the latest chat_message *for* this conversation via ?from=
async function fetchLatestChat(convId) {
  try {
    const { data } = await axios.get(`${API}/notifications`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: {
        kind: 'chat_message',
        from: convId,
        page: 1,
        seen: false
      }
    })
    return data?.[0]
  } catch {
    setError('Unable to refresh chat messages.')
  }
}

// on WS new_message, re-fetch *only* the newest chat_message
async function handleNewMessage(wsMsg) {
  if (!wsMsg) return
  const targetId = wsMsg.by_user_id === myUserId.value
    ? wsMsg.for_user_id
    : wsMsg.by_user_id
  if (!targetId) return

  const convId = activeConversation.value?.conversationId

  if (convId && targetId === convId) {
    const m = await fetchLatestChat(convId)
    if (!m) return

    messages.value.push({
      id:        m.message_id,
      text:      m.content,
      timestamp: m.created_on,
      fromMe:    m.by_user_id === myUserId.value
    })
    await nextTick()
    scrollToBottom()

    const conv = conversations.value.find(c => c.conversationId === convId)
    if (conv) {
      conv.lastMessage = m.content
      conv.hasUnread   = false
      conversations.value = [
        conv,
        ...conversations.value.filter(c => c.conversationId !== convId)
      ]

      try {
        await axios.put(
          `${API}/notifications/viewed`,
          { ids: [m.message_id] },
          { headers: { Authorization: `Bearer ${authStore.token}` } }
        )
      } catch {
        // ignore silently; notification center will retry on next fetch
      }
    }
    return
  }

  const conv = conversations.value.find(c => c.conversationId === targetId)
  if (conv) {
    conv.lastMessage = wsMsg.content || conv.lastMessage
    conv.hasUnread = true
    conversations.value = [
      conv,
      ...conversations.value.filter(c => c.conversationId !== targetId)
    ]
  }
}

onMounted(async () => {
  await loadMe()
  connectSocket()

  socket.on('new_message', handleNewMessage)

  if (!errorMessage.value) {
    await loadMatches()
  }

  socket.on('connect', async () => {
    socketReady.value = true
    await loadMatches()
  })
  socket.on('disconnect', () => {
    socketReady.value = false
  })
})

watch(
  () => messages.value.length,
  async () => {
    await nextTick()
    scrollToBottom()
  }
)

function openUserModal() {
  if (activeConversation.value) showUserModal.value = true
}

function handleUserAction(status) {
  if (status === 'unliked') {
    const drop = activeConversation.value.conversationId
    conversations.value = conversations.value.filter(c => c.conversationId !== drop)
    activeConversation.value = null
    chatStore.activeConversationId.value = null
  }
  showUserModal.value = false
}
</script>

<style scoped>
.chat-container            { height: 100%; }
.conversation-list         { border-right: 1px solid #eee; }
.conversation-list .active { background: rgba(0,0,0,0.04); }
.chat-window               { display: flex; flex-direction: column; }
.messages-wrapper          { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.messages                  { padding: 8px 8px 24px; height: 100%; min-height: 0; overflow-y: auto; }
.message                   { margin-bottom: 8px; }
.message.me                { text-align: right; }
.message.them              { text-align: left; }
.scroll-anchor             { height: 1px; }
.timestamp                 { display: block; font-size: 0.75em; color: #666; }
.conversation-title        { cursor: pointer; text-decoration: underline; }
.status-pill               { margin-left: 8px; font-size: 0.75rem; color: #666; }
.status-pill.online        { color: #1b5e20; }
.status-line               { color: #666; }
.status-line.online        { color: #1b5e20; }
.unread-dot                { width: 10px; height: 10px; border-radius: 50%; background: #f44336; display: inline-block; margin-left: 6px; }
.user-modal :deep(.v-overlay__content) {
  width: min(640px, 96vw);
}
</style>
