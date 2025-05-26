<template>
  <v-container fluid class="pa-0 chat-container">
    <v-row no-gutters class="fill-height">
      <!-- Conversation List -->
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
              <!-- avatar via prepend slot -->
              <template #prepend>
                <v-avatar>
                  <!-- if your API returns an avatar URL, replace conv.avatar here -->
                  <v-img :src="conv.avatar || '/default-avatar.png'" />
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
            <span v-if="activeConversation">{{ activeConversation.withUserName }}</span>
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
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import socket from '../services/socket.js'
import { authStore } from '../store/auth'

// Vuetify 3 components
import {
  VContainer,
  VRow,
  VCol,
  VCard,
  VList,
  VListItem,
  VListSubheader,
  VListItemTitle,
  VListItemSubtitle,
  VAvatar,
  VImg,
  VDivider,
  VCardTitle,
  VCardText,
  VCardActions,
  VTextField,
  VBtn,
  VIcon,
} from 'vuetify/components'

const conversations      = ref([])
const activeConversation = ref(null)
const messages           = ref([])
const draft              = ref('')

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour:   '2-digit',
    minute: '2-digit',
  })
}

async function loadMatches() {

  const API = import.meta.env.VITE_API_URL
  try {
    const resp = await axios.get(`${API}/matches`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    conversations.value = resp.data.map(m => ({
      conversationId: m.auth_user_id,
      withUserName:   m.first_name,
      avatar:         m.avatarUrl || '',    // if you add avatars to your view
      lastMessage:    ''                    // empty until we fetch messages
    }))
  } catch (e) {
    console.error('Failed to load matches', e)
  }
  console.log('Conversations loaded:', conversations.value)
}

function selectConversation(conv) {
  activeConversation.value = conv
  messages.value = []
  socket.emit('get_messages', { conversationId: conv.conversationId })
}

function sendMessage() {
  const conv = activeConversation.value
  const text = draft.value.trim()
  if (!conv || !text) return

  socket.emit(
    'new_message',
    { conversationId: conv.conversationId, content: text },
    ack => {
      messages.value.push({
        id:        ack.id,
        text:      ack.content,
        timestamp: ack.timestamp,
        fromMe:    true,
      })
      conv.lastMessage = ack.content
      draft.value = ''
    }
  )
}

onMounted(() => {
  loadMatches()

  socket.on('messages', msgs => {
    messages.value = msgs.map(m => ({
      id:        m.id,
      text:      m.content,
      timestamp: m.timestamp,
      fromMe:    m.senderId === authStore.userId,
    }))
  })

  socket.on('message', m => {
    if (m.conversationId === activeConversation.value?.conversationId) {
      messages.value.push({
        id:        m.id,
        text:      m.content,
        timestamp: m.timestamp,
        fromMe:    m.senderId === authStore.userId,
      })
    }
    const conv = conversations.value.find(c => c.conversationId === m.conversationId)
    if (conv) conv.lastMessage = m.content
  })
})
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
</style>
