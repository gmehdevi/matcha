import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsResponse,
} from "@nestjs/websockets";
import { from, Observable } from "rxjs";
import { map } from "rxjs/operators";
import { Server } from "socket.io";
import { MessagesService } from "../messages/messages.service";
import { MessageQueryDto } from "../dto/message.dto";

@WebSocketGateway({
  cors: {
    origin: "*",
  },
})
export class EventsGateway {
  @WebSocketServer()
  server: Server;

  constructor(private readonly messagesService: MessagesService) {}

  @SubscribeMessage("events")
  findAll(@MessageBody() data: any): Observable<WsResponse<number>> {
    return from([1, 2, 3]).pipe(
      map((item) => ({ event: "events", data: item })),
    );
  }

  @SubscribeMessage("identity")
  async identity(@MessageBody() data: number): Promise<number> {
    return data;
  }

  @SubscribeMessage("hello")
  async hello() {
    console.log("EHLLO GOT");
    return "Hello World!";
  }

@SubscribeMessage("notifications")
  async notifications() {
    const query: MessageQueryDto = {
      kind: ["notification", "system_message"],
      page: 1,
      seen: false,
    };

    const messages = await this.messagesService.getMessages(query);
    return messages;
  }
}
