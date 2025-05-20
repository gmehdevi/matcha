import {
  Controller,
  Get,
  Query,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { MessageQueryDto } from "../dto/message.dto";

@Controller("messages")
export class MessagesController {
  constructor(private readonly dbContext: DbContext) {}

  // GET /api/messages/
  @UseGuards(JwtAuthGuard)
  @Get("/")
  async messages(
    @Query(new ValidationPipe({ transform: true })) query: MessageQueryDto,
  ) {
    const { kind, page, seen } = query;

    const whereClauses: string[] = [];
    const values: any[] = [];

    if (kind !== undefined) {
      const kindClauses: string[] = [];
      ["notification", "chat_message", "system_message"].map((m) => {
        if (kind.includes(m)) {
          values.push(m);
          kindClauses.push(`m.kind = $${values.length}`);
        }
      });
      whereClauses.push(
        kindClauses.length ? `(${kindClauses.join(" OR ")})` : "",
      );
    }

    if (seen !== undefined) {
      values.push(seen);
      whereClauses.push(`m.seen = $${values.length}`);
    }

    const PAGE_LIMIT = 10;

    values.push(page * PAGE_LIMIT); // LIMIT
    values.push(page * PAGE_LIMIT - PAGE_LIMIT); // OFFSET

    const where = whereClauses.length
      ? `AND ${whereClauses.join(" AND ")}`
      : "";

    const dbQuery = `
    SELECT * FROM messages m
    WHERE m.for_user_id = get_current_auth_user_id() ${where}
    ORDER BY m.created_on DESC
    LIMIT $${values.length - 1} OFFSET $${values.length}

    `;

    const messages = await this.dbContext.query(dbQuery, values);
    return messages.rows;
  }
}
