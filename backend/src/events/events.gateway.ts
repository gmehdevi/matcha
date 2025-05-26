import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import * as jwt from "jsonwebtoken";
import { EventsService } from "./events.service";

@WebSocketGateway({
  cors: {
    origin: "*",
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private clients: Map<number, Socket> = new Map();

  constructor(private readonly eventsService: EventsService) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.auth?.token;
    if (!token) {
      client.disconnect();
      console.log("ERROR WS AUTH");
      return;
    }
    try {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET || "");
      client.data.user = { id: decoded.sub };

      this.clients.set(decoded.sub, client);

      console.log("FOUND CLINET", decoded);
    } catch (err) {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.user?.id;
    if (userId) {
      this.clients.delete(userId);
      console.log(`User ${userId} disconnected`);
    }
  }

  @SubscribeMessage("hello")
  async hello() {
    console.log("EHLLO GOT");
    return "Hello World!";
  }

  @SubscribeMessage("notifications")
  async notifications(@ConnectedSocket() client: Socket) {
    const auth_user_id = client.data.user!.id;
    console.log("REQUESTED notifications", auth_user_id);
    return await this.eventsService.getNotifications(auth_user_id);
  }

  @SubscribeMessage("conversations")
  async conversations(@ConnectedSocket() client: Socket) {
    const auth_user_id = client.data.user!.id;
    console.log("REQUESTED conversations", auth_user_id);
    return await this.eventsService.getConversations(auth_user_id);
  }

  sendMessageToUser(userId: number, message: any) {
    console.log("ALL CLIENTS:", this.clients.size);
    const client = this.clients.get(userId);
    if (client) {
      console.log("EMMITING message to", client.data.user.id, message);
      client.emit("new_message", message);
    } else {
      console.log(`User ${userId} is not connected`);
    }
  }
}
