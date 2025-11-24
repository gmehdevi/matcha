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
import format = require("pg-format");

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
      this.setIsConnected(decoded.sub, true);
    } catch (err) {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.user?.id;
    if (userId) {
      this.setIsConnected(userId, false);
      this.clients.delete(userId);
      console.log(`CLIENT WS CONNECTION ${userId} disconnected`);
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

    console.log("EMMITING messagxe to", client?.data.user.id, message);

    if (!client) {
      console.log(`User ${userId} is not connected`);
      return;
    }

    const dbClient = await pool.connect();
    try {
      await dbClient.query("BEGIN;");
      await dbClient.query(format("SET LOCAL rls.authId = %L", userId));

      const fullMessage = await dbClient.query(
        `SELECT * FROM messages m WHERE m.message_id = $1
          AND (
            m.kind != 'chat_message'
            OR EXISTS (
              SELECT 1 FROM matches_view mv
              WHERE (
                (mv.user1_id = m.by_user_id AND mv.user2_id = m.for_user_id) OR
                (mv.user1_id = m.for_user_id AND mv.user2_id = m.by_user_id)
              )
            )
          )`,
        [message.message_id],
      );

      if (fullMessage.rowCount === 0) {
        console.log("NOT allowed to see message");
        await dbClient.query("COMMIT;");
        return;
      }

      const m = fullMessage.rows[0];
      var sent_by = undefined;

      if (m.by_user_id) {
        const res = await dbClient.query(
          `SELECT u.first_name FROM users u WHERE u.auth_user_id = $1;`,
          [m.by_user_id],
        );
        if (res.rowCount != 1) {
          console.log("USER NOT allowed to see notif");
          await dbClient.query("COMMIT;");
          return;
        } else {
          sent_by = res.rows[0].first_name;
        }
      } else {
        sent_by = "System";
      }

      client.emit("new_message", {
        ...m,
        sent_by,
      });

      await dbClient.query("COMMIT;");
    } catch (e) {
      await dbClient.query("ROLLBACK;");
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

  async setIsConnected(authId: number, status: boolean) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(format("SET LOCAL rls.authId = %L", authId));
      await client.query(
        "UPDATE users SET is_connected = $2, last_connect = $3 WHERE auth_user_id = $1",
        [authId, status, new Date(Date.now())],
      );
      await client.query("COMMIT;");
    } catch (e) {
      await client.query("ROLLBACK;");
      throw e;
    } finally {
      client.release();
    }
  }
}
