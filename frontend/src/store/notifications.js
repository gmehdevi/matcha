// src/store/notifications.js
import { reactive, watch } from "vue";
import socket, { connectSocket } from "../services/socket.js";
import axios from "axios";
import { authStore } from "./auth";
import { chatStore } from "./chatStore";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// prevent re-attaching listeners / re-showing dismissed notifications
let initialized = false;
let newMsgHandler = null;
const dismissed = new Set(); // IDs that were already closed on the client

export const notifications = reactive({
  list: [],

  /** 
   * Fetch page 1 unseen notifications of any kind,
   * then filter out chat messages for the active convo
   * and prefix each with sender name.
   */
  async fetch() {
    if (!authStore.token) return;
    try {
      const res = await axios.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: {
          page: 1,
          seen: false,
        },
      });

      const activeId = chatStore.activeConversationId.value;

      this.list = res.data
        .filter(n =>
          // do not show notifications the user already dismissed locally
          !dismissed.has(n.message_id) &&
          (
            // always keep notification and system_message
            n.kind === "notification" ||
            n.kind === "system_message" ||
            // include chat_message only if it's not for the active convo
            (n.kind === "chat_message" &&
              n.by_user_id  !== activeId &&
              n.for_user_id !== activeId)
          )
        )
        .map(n => ({
          id:      n.message_id,
          message: `${n.sent_by}: ${n.content}`,
          raw:     n,
          timeout: 3000,
        }));
    } catch {
      this.list = [];
    }
  },

  /**
   * Mark a set of IDs seen and remove them from list.
   */
  async markSeen(ids) {
    if (!ids?.length) return;

    // mark locally so fetch() never re-adds them
    ids.forEach(id => dismissed.add(id));

    try {
      await axios.put(
        `${API}/notifications/viewed`,
        { ids },
        { headers: { Authorization: `Bearer ${authStore.token}` } }
      );
      ids.forEach(id => {
        const idx = this.list.findIndex(n => n.id === id);
        if (idx !== -1) this.list.splice(idx, 1);
      });
    } catch {
      // Keep entries in the list so they can be retried on next fetch.
    }
  },

  /**
   * Initialize: ensure socket is connected, do an initial fetch,
   * then bind WS exactly once.
   */
  init() {
    if (!authStore.token) return;
    if (initialized) return;          // <-- prevent double init
    initialized = true;

    // ensure socket is up (harmless if App already called connectSocket)
    connectSocket();

    // initial load
    this.fetch();

    // store handler so we can off() it
    newMsgHandler = (msg) => {
      const activeId = chatStore.activeConversationId.value;

      // skip re-fetch if it's a chat_message for the open convo
      if (
        msg.kind === "chat_message" &&
        (msg.by_user_id === activeId || msg.for_user_id === activeId)
      ) {
        return;
      }

      // otherwise re-fetch all notifications
      this.fetch();
    };

    socket.on("new_message", newMsgHandler);
  },

  /**
   * Optional: used on logout / NotificationCenter unmount.
   */
  destroy() {
    if (!initialized) return;
    initialized = false;

    if (newMsgHandler) {
      socket.off("new_message", newMsgHandler);
      newMsgHandler = null;
    }
  },
});

/**
 * Whenever the active conversation changes,
 * remove any lingering chat_message notifications for it.
 */
watch(
  () => chatStore.activeConversationId.value,
  activeId => {
    if (!activeId) return;
    notifications.list = notifications.list.filter(n =>
      n.raw.kind !== "chat_message" ||
      (n.raw.by_user_id !== activeId && n.raw.for_user_id !== activeId)
    );
  }
);
