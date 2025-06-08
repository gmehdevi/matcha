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
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { MarkMessagesSeenDto, MessageQueryDto } from "../dto/message.dto";

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly dbContext: DbContext) {}

  // GET /api/notifications/
  @UseGuards(JwtAuthGuard)
  @Get() 
  async notifications(
    @Query(new ValidationPipe({ transform: true })) query: MessageQueryDto,
  ) {
    const { kind, page, seen, from } = query;

    const whereClauses: string[] = [];
    const values: any[] = [];

    if (kind !== undefined) {
      const kindClauses: string[] = [];
      ["notification", "system_message"].map((m) => {
        if (kind.includes(m)) {
          values.push(m);
          kindClauses.push(`m.kind = $${values.length}`);
        }
      });
      if (kind.includes("chat_message")) {
        kindClauses.push(`
          (
            m.kind = 'chat_message'
            AND EXISTS (
              SELECT 1 FROM matches_view mv
              WHERE (
                (mv.user1_id = m.by_user_id AND mv.user2_id = m.for_user_id) OR
                (mv.user1_id = m.for_user_id AND mv.user2_id = m.by_user_id)
              )
            )
          )
          `);
      }
      if (kindClauses.length > 0) {
        whereClauses.push(`(${kindClauses.join(" OR ")})`);
      }
    }

    if (seen !== undefined) {
      values.push(seen);
      whereClauses.push(`m.seen = $${values.length}`);
    }

    if (
      from !== undefined &&
      kind !== undefined &&
      kind.length === 1 &&
      kind.includes("chat_message")
    ) {
      values.push(from);
      whereClauses.push(
        `((m.by_user_id = $${values.length} AND m.for_user_id = get_current_auth_user_id())
          OR 
          (m.by_user_id = get_current_auth_user_id() AND m.for_user_id = $${values.length}))`,
      );
    } else if (from !== undefined) {
      values.push(from);
      whereClauses.push(
        `m.by_user_id = $${values.length} AND m.for_user_id = get_current_auth_user_id()`,
      );
    } else {
      whereClauses.push("m.for_user_id = get_current_auth_user_id()");
    }

    const PAGE_LIMIT = 10;

    values.push(page * PAGE_LIMIT); // LIMIT
    values.push(page * PAGE_LIMIT - PAGE_LIMIT); // OFFSET

    const where = whereClauses.length
      ? `AND ${whereClauses.join(" AND ")}`
      : "";

    const dbQuery = `
    SELECT m.*, COALESCE(u.first_name, 'System') AS sent_by
    FROM messages m
    LEFT JOIN users u ON m.by_user_id = u.auth_user_id
    WHERE (m.by_user_id IS NULL OR u.auth_user_id IS NOT NULL)
    ${where}
    ORDER BY m.created_on DESC
    LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    // if (kind?.includes("chat_message")) {
    //   console.log("values", values);
    //   console.log("WHERE CLAUSES", whereClauses);
    //   console.log("NOTIF QUERY", dbQuery);
    // }

    const notifications = await this.dbContext.query(dbQuery, values);
    return notifications.rows;
  }

  @UseGuards(JwtAuthGuard)
  @Put("viewed")
  @UsePipes(new ValidationPipe({ transform: true }))
  async viewed(@Body() body: MarkMessagesSeenDto) {
    const ids = body.ids;

    const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ");
    const query = `
    UPDATE messages SET seen = true 
    WHERE for_user_id = get_current_auth_user_id() AND message_id IN (${placeholders})
    `;

    await this.dbContext.query(query, ids);

    return { message: "success" };
  }
}
