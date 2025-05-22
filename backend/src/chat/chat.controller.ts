import { Body, Controller, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import { ChatMessageDto } from "../dto/chat.dto";
import { DbContext } from "../db/db-context";

@Controller("chat")
export class ChatController {
  constructor(private readonly dbContext: DbContext) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async sendMessage(@Req() req: Request, @Body() dto: ChatMessageDto) {
    await this.dbContext.query(
      `INSERT INTO messages (by_user_id, for_user_id, kind, content)
         VALUES ($1, $2, $3, $4)`,
      [req.user!.authUserId, dto.recipientId, "chat_message", dto.message],
    );
    return { message: "success" };
  }
}
