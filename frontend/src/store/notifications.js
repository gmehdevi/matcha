import { reactive } from "vue";
import socket, { connectSocket } from "../services/socket.js";
import axios from "axios";
import { authStore } from "./auth";

const API = import.meta.env.VITE_API_URL.replace(/\/$/, "");

export const notifications = reactive({
  list: [],

  async fetch() {
    if (!authStore.token) return;
    try {
      console.log("[notifications] HTTP GET /notifications");
      const res = await axios.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${authStore.token}` },
        params: {
          kind: ["notification", "system_message"],
          page: 1,
          seen: false
        }
      });
      console.log("[notifications] fetched:", res.data);
      this.list = res.data.map(n => ({
        id:      n.message_id,
        message: n.content,
        timeout: 3000
      }));
    } catch (err) {
      console.error("[notifications] fetch failed", err);
    }
  },

  async markSeen(ids) {
    if (!ids?.length) return;
    try {
      await axios.put(`${API}/notifications/viewed`, { ids }, {
        headers: { Authorization: `Bearer ${authStore.token}` }
      });
      ids.forEach(id => {
        const idx = this.list.findIndex(n => n.id === id);
        if (idx !== -1) this.list.splice(idx, 1);
      });
    } catch (err) {
      console.error("[notifications] markSeen failed", err);
    }
  },

  init() {
    if (!authStore.token) return;

    this.fetch();

    connectSocket();
    socket.on("new_message", msg => {
      console.log("[notifications] WS new_message:", msg);
      if (msg.kind !== "chat_message") {
        this.fetch();
      }
    });
  }
});
