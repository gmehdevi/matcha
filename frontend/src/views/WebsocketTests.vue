<template>
    <div>
        Hello websocket tests
    </div>

</template>

<script setup lang="ts">

import { onMounted } from 'vue';

  import { io, Socket } from 'socket.io-client'

//   const socket: Socket = io(import.meta.env.VITE_API_URL || '', {
//     auth: { token: authStore.token }
//   })

  const socket = io("http://localhost:3000", {autoConnect: false});

  onMounted(() => {
    console.log("SETUP SOCKET? mount");
    socket.connect();
    setTimeout(() => {socket.emit("hello"); console.log("sent hello")}, 1000)

  });
</script>