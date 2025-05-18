<template>
    <v-container fluid class="pa-0 chat-container">
      <v-row no-gutters class="fill-height">
        <v-col cols="4" class="conversation-list pa-2">
          <v-card flat class="fill-height">
            <v-list two-line>
              <v-subheader>Matches</v-subheader>
              <v-divider />
              <v-list-item
                v-for="conv in conversations"
                :key="conv.id"
                :class="{ 'active': conv.id === activeConversation?.id }"
                @click="selectConversation(conv)"
              >
                <v-list-item-avatar>
                  <v-img :src="conv.avatar" />
                </v-list-item-avatar>
                <v-list-item-content>
                  <v-list-item-title>{{ conv.name }}</v-list-item-title>
                  <v-list-item-subtitle>{{ conv.lastMessage }}</v-list-item-subtitle>
                </v-list-item-content>
              </v-list-item>
            </v-list>
          </v-card>
        </v-col>
  
        <v-col cols="8" class="chat-window pa-2 d-flex flex-column">
          <v-card flat class="flex-grow-1 d-flex flex-column">
            <v-card-title>
              <span v-if="activeConversation">{{ activeConversation.name }}</span>
              <span v-else>No conversation selected</span>
            </v-card-title>
            <v-divider />
  
            <v-card-text class="messages flex-grow-1 overflow-y-auto">
              <div
                v-for="msg in messages"
                :key="msg.id"
                :class="['message', msg.fromMe ? 'me' : 'them']"
              >
                <strong v-if="!msg.fromMe">{{ msg.author }}:</strong>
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
  
  <script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { io, Socket } from 'socket.io-client'
  import { authStore } from '../store/auth'
  
  interface Conversation {
    id: number
    name: string
    avatar: string
    lastMessage: string
  }
  
  interface Message {
    id: string
    conversationId: number
    author: string
    text: string
    timestamp: string
    fromMe: boolean
  }
  
  const socket: Socket = io(import.meta.env.VITE_API_URL || '', {
    auth: { token: authStore.token }
  })
  
  const conversations = ref<Conversation[]>([])
  const activeConversation = ref<Conversation|null>(null)
  const messages = ref<Message[]>([])
  const draft = ref('')
  
  function formatTime(ts: string) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  
  function selectConversation(conv: Conversation) {
    if (activeConversation.value) {
      socket.emit('leaveRoom', { conversationId: activeConversation.value.id })
    }
    activeConversation.value = conv
    messages.value = []
    socket.emit('joinRoom', { conversationId: conv.id })
    socket.emit('getHistory', { conversationId: conv.id })
  }
  
  function sendMessage() {
    if (!draft.value.trim() || !activeConversation.value) return
    const payload = {
      conversationId: activeConversation.value.id,
      text: draft.value
    }
    socket.emit('sendMessage', payload)
    draft.value = ''
  }
  
  onMounted(() => {
    socket.emit('getConversations')
  
    socket.on('conversations', (list: Conversation[]) => {
      conversations.value = list
    })
  
    socket.on('history', (msgs: Message[]) => {
      messages.value = msgs.map(m => ({ ...m, fromMe: m.authorId === authStore.userId }))
    })
  
    socket.on('message', (m: Message) => {
      if (m.conversationId === activeConversation.value?.id) {
        messages.value.push({ ...m, fromMe: m.authorId === authStore.userId })
      }
      const conv = conversations.value.find(c => c.id === m.conversationId)
      if (conv) conv.lastMessage = m.text
    })
  
    window.addEventListener('beforeunload', () => {
      socket.disconnect()
    })
  })
  </script>
  
  <style scoped>
  .chat-container { height: 100%; }
  .conversation-list { border-right: 1px solid #eee; }
  .conversation-list .active { background: rgba(0,0,0,0.04); }
  .chat-window { display: flex; flex-direction: column; }
  .messages { padding: 8px; }
  .message { margin-bottom: 8px; }
  .message.me { text-align: right; }
  .message.them { text-align: left; }
  .timestamp { display: block; font-size: 0.75em; color: #666; }
  </style>
  