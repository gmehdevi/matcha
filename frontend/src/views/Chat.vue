<template>
  <v-container fluid class="pa-0 chat-container">
    <v-row no-gutters class="fill-height">

      <!-- Matches List -->
      <v-col cols="4" class="conversation-list pa-2">
        <v-card flat class="fill-height">
          <v-list two-line>
            <v-list-subheader>Matches</v-list-subheader>
            <v-divider/>
            <v-list-item
              v-for="conv in conversations"
              :key="conv.conversationId"
              :class="{ active: conv.conversationId === activeConversation?.conversationId }"
              @click="selectConversation(conv)"
            >
              <template #prepend>
                <v-avatar>
                  <v-img :src="conv.profile || '/default-avatar.png'" />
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
              <v-img :src="activeConversation?.profile || '/default-avatar.png'" />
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
          <v-divider/>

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
          <v-divider/>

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
    <v-dialog
      v-model="showUserModal"
      max-width="600"
      persistent
    >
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
import { ref, onMounted } from 'vue'
import axios from 'axios'
import socket, { connectSocket } from '../services/socket.js'
import { authStore } from '../store/auth'
import UserModal from '../components/UserModal.vue'
import {
  VContainer, VRow, VCol, VCard, VList, VListItem, VListSubheader,
  VListItemTitle, VListItemSubtitle, VAvatar, VImg, VDivider,
  VCardTitle, VCardText, VCardActions, VTextField, VBtn, VIcon,
  VDialog
} from 'vuetify/components'

const conversations      = ref([])
const activeConversation = ref(null)
const messages           = ref([])
const draft              = ref('')
const showUserModal      = ref(false)

const API = import.meta.env.VITE_API_URL.replace(/\/$/, '')

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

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
        profile:        user.profile,    // <-- use the profile field
        lastMessage:    ''
      }
    }))
  } catch (e) {
    console.error('loadMatches failed', e)
  }
}

async function selectConversation(conv) {
  activeConversation.value = conv
  messages.value = []
  try {
    const { data } = await axios.get(`${API}/notifications`, {
      headers: { Authorization: `Bearer ${authStore.token}` },
      params: {
        kind: ['chat_message'],
        page: 1,
        seen: false
      }
    })
    // filter only the two-way messages for this conv
    const chat = data
      .filter(m =>
        (m.by_user_id === conv.conversationId && m.for_user_id === authStore.userId) ||
        (m.for_user_id === conv.conversationId && m.by_user_id === authStore.userId)
      )
      .sort((a, b) => new Date(a.created_on) - new Date(b.created_on))
      .map(m => ({
        id:        m.message_id,
        text:      m.content,
        timestamp: m.created_on,
        fromMe:    m.by_user_id === authStore.userId
      }))

    messages.value = chat
    if (chat.length) {
      conv.lastMessage = chat.at(-1).text
    }
  } catch (e) {
    console.error('load chat failed', e)
  }
}

function sendMessage() {
  if (!activeConversation.value) return
  const text = draft.value.trim()
  if (!text) return

  axios.post(`${API}/chat`, {
    recipientId: activeConversation.value.conversationId,
    message:     text
  }, {
    headers: { Authorization: `Bearer ${authStore.token}` }
  })
  .then(() => {
    draft.value = ''
  })
  .catch(e => console.error('send failed', e))
}

onMounted(() => {
  connectSocket()
  loadMatches()

  socket.on('new_message', m => {
    if (m.kind === 'chat_message') {
      // update list preview
      const conv = conversations.value.find(c => c.conversationId === m.by_user_id)
      if (conv) conv.lastMessage = m.content

      // if this message belongs to the open chat, append it
      if (activeConversation.value?.conversationId === m.by_user_id) {
        messages.value.push({
          id:        m.message_id,
          text:      m.content,
          timestamp: m.created_on,
          fromMe:    m.by_user_id === authStore.userId
        })
      }
    }
  })
})

function openUserModal() {
  if (activeConversation.value) showUserModal.value = true
}

function handleUserAction(status) {
  if (status === 'unliked') {
    conversations.value = conversations.value.filter(
      c => c.conversationId !== activeConversation.value.conversationId
    )
    activeConversation.value = null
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
