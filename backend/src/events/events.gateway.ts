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
import { pool } from "../db/db";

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
      console.log("CLIENT IS MISSING AUTH FOR WS CONNECTION");
      return;
    }
    try {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET || "");
      client.data.user = { id: decoded.sub };

      this.clients.set(decoded.sub, client);

      console.log("CLIENT WS CONNECTION", decoded);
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

  async sendMessageToUser(userId: number, message: any) {
    const client = this.clients.get(userId);

    // console.log("EMMITING messagxe to", client.data.user.id, message);

    if (!client) {
      console.log(`User ${userId} is not connected`);
      return;
    }
    if (message.by_user_id === undefined) {
      console.log("NO BY user id!");
      client.emit("new_message", message);
      return;
    }

    const dbClient = await pool.connect();
    try {
      await dbClient.query("BEGIN;");
      await dbClient.query(`SET LOCAL rls.authId = '${userId}';`);

      const res = await dbClient.query(
        `SELECT u.first_name FROM users u WHERE u.auth_user_id = $1;`,
        [message.by_user_id],
      );
      await dbClient.query("COMMIT;");
      if (res.rowCount != 1) {
        console.log("USER NOT allowed to see notif");
        return;
      }

      client.emit("new_message", {
        ...message,
        sender_name: res.rows[0].first_name,
      });
    } catch (e) {
      dbClient.query("ROLLEBACK;");
      console.log("Error in socket query");
      throw e;
    } finally {
      dbClient.release();
    }

    // TODO finish this and test it
    // if (message.kind === "chat_message") {
    //   const matchRes = await dbClient.query(
    //     `SELECT 1 FROM matches_view
    //       WHERE (user1_id = $1 AND user2_id = $2)
    //           OR (user1_id = $2 AND user2_id = $1)
    //       LIMIT 1`,
    //     [userId, message.by_user_id],
    //   );

    //   if (matchRes.rowCount !== 1) {
    //     console.log(
    //       "Users are not matched are not allowed to send/receive chat_message.",
    //     );
    //     return;
    //   }
    // }
  }
}
