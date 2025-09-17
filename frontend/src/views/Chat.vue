<template>
  <v-container fluid class="pa-0 chat-container">
    <v-row no-gutters class="fill-height">
      <!-- Matches List -->
      <v-col cols="4" class="conversation-list pa-2">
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
              <v-list-item-title>{{ conv.withUserName }}</v-list-item-title>
              <v-list-item-subtitle>{{ conv.lastMessage }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>

      <!-- Chat Window -->
      <v-col cols="8" class="chat-window pa-2 d-flex flex-column">
        <v-card flat class="flex-grow-1 d-flex flex-column">
          <v-card-title>
            <v-avatar class="mr-2">
              <secure-image  :src="activeConversation?.profile" />
            </v-avatar>
            <span
              v-if="activeConversation"
              class="conversation-title"
              @click="openUserModal"
            >
              {{ activeConversation.withUserName }}
            </span>
            <span v-else>No conversation selected</span>
          </v-card-title>
          <v-divider />

          <v-card-text class="messages flex-grow-1 overflow-y-auto">
            <div
              v-for="msg in messages"
              :key="msg.id"
              :class="['message', msg.fromMe ? 'me' : 'them']"
            >
              <strong v-if="!msg.fromMe">{{ activeConversation.withUserName }}:</strong>
              <span>{{ msg.text }}</span>
              <small class="timestamp">{{ formatTime(msg.timestamp) }}</small>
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
    <v-dialog v-model="showUserModal" max-width="600" persistent>
      <UserModal
        v-if="activeConversation"
        :id="activeConversation.conversationId"
        @close="showUserModal = false"
        @action="handleUserAction"
      />
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted, nextTick, onBeforeUnmount } from 'vue'
import axios from 'axios'
import socket, { connectSocket } from '../services/socket.js'
import { authStore } from '../store/auth'
import { chatStore } from '../store/chatStore'
import UserModal from '../components/UserModal.vue'
import {
  VContainer, VRow, VCol, VCard, VList, VListItem,
  VListSubheader, VListItemTitle, VListItemSubtitle,
  VAvatar, VImg, VDivider, VCardTitle, VCardText,
  VCardActions, VTextField, VBtn, VIcon, VDialog
} from 'vuetify/components'
import SecureImage from '../components/SecureImage.vue'

const API = import.meta.env.VITE_API_URL.replace(/\/$/, '')

// reactive state
const myUserId           = ref(null)
const conversations      = ref([])
const activeConversation = ref(null)
const messages           = ref([])
const draft              = ref('')
const showUserModal      = ref(false)

// clear activeConversationId when leaving this component
onBeforeUnmount(() => {
  chatStore.activeConversationId.value = null
})

// friendly time formatter
function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour:   '2-digit',
    minute: '2-digit',
  })
}

// ① Fetch the current user’s ID
async function loadMe() {
  try {
    const { data } = await axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    myUserId.value = data.auth_user_id ?? data.id
  } catch (err) {
    console.error('Failed to fetch /auth/me', err)
  }
}

// ② Load your matches list + per-user profile
async function loadMatches() {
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
        lastMessage:    ''
      }
    }))
    // auto-open first
    if (conversations.value.length) {
      await selectConversation(conversations.value[0])
    }
  } catch (e) {
    console.error('loadMatches failed', e)
  }
}

// ③ Fetch the full chat history when you click a conversation
async function selectConversation(conv) {
  chatStore.activeConversationId.value = conv.conversationId

  activeConversation.value = conv
  messages.value = []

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
      conv.lastMessage = messages.value.at(-1).text
      await nextTick()
      scrollToBottom()
    }
  } catch (e) {
    console.error('load chat failed', e)
  }
}

// ④ Send a new chat message (HTTP) + local echo
function sendMessage() {
  const conv = activeConversation.value
  const text = draft.value.trim()
  if (!conv || !text) return

  axios.post(
    `${API}/chat`,
    { recipientId: conv.conversationId, message: text },
    { headers: { Authorization: `Bearer ${authStore.token}` } }
  )
  .then(() => {
    const now = new Date().toISOString()
    messages.value.push({
      id:        `local-${now}`,
      text,
      timestamp: now,
      fromMe:    true
    })
    conv.lastMessage = text
    draft.value = ''
    nextTick(scrollToBottom())
  })
  .catch(err => console.error('send failed', err))
}

// helper to auto-scroll
function scrollToBottom() {
  const container = document.querySelector('.messages')
  if (container) {
    container.scrollTop = container.scrollHeight
  }
}

// NEW: fetch the latest chat_message *for* this conversation via ?from=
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
    return data[0]
  } catch (err) {
    console.error('fetchLatestChat failed', err)
  }
}

// NEW: on WS new_message, re-fetch *only* the newest chat_message
async function handleNewMessage(wsMsg) {
  // only care about chat messages

  // grab the ID of the conversation the user is currently viewing
  const convId = activeConversation.value?.conversationId
  if (!convId) return

  // fetch the single newest chat_message for that convo
  const m = await fetchLatestChat(convId)

  if (!m) return

  // append into the open chat
  messages.value.push({
    id:        m.message_id,
    text:      m.content,
    timestamp: m.created_on,
    fromMe:    m.by_user_id === myUserId.value
  })
  await nextTick()
  scrollToBottom()

  // bump the preview in the list & move it to top
  const conv = conversations.value.find(c => c.conversationId === convId)
  if (conv) {
    conv.lastMessage = m.content
    conversations.value = [
      conv,
      ...conversations.value.filter(c => c.conversationId !== convId)
    ]

    await axios.put(
    `${API}/notifications/viewed`,
    { ids: [m.message_id] },
    { headers: { Authorization: `Bearer ${authStore.token}` } }
  )
  console.log('Notification marked as viewed from here:', m.message_id);

  }
}

onMounted(async () => {
  await loadMe()
  connectSocket()

  socket.on('new_message', handleNewMessage)

  await loadMatches()
})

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
.messages                  { padding: 8px; }
.message                   { margin-bottom: 8px; }
.message.me                { text-align: right; }
.message.them              { text-align: left; }
.timestamp                 { display: block; font-size: 0.75em; color: #666; }
.conversation-title        { cursor: pointer; text-decoration: underline; }
</style>