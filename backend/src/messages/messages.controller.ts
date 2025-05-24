// messages.controller.ts
import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { MarkMessagesSeenDto, MessageQueryDto } from "../dto/message.dto";
import { MessagesService } from "./messages.service";

@Controller("messages")
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async messages(
    @Query(new ValidationPipe({ transform: true })) query: MessageQueryDto,
  ) {
    return this.messagesService.getMessages(query);
  }

  @UseGuards(JwtAuthGuard)
  @Put("viewed")
  @UsePipes(new ValidationPipe({ transform: true }))
  async viewed(@Body() body: MarkMessagesSeenDto) {
    return this.messagesService.markMessagesAsSeen(body);
  }
}
