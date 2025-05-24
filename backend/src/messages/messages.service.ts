// messages.service.ts
import { Injectable } from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { MarkMessagesSeenDto, MessageQueryDto } from "../dto/message.dto";

@Injectable()
export class MessagesService {
  private readonly PAGE_LIMIT = 10;

  constructor(private readonly dbContext: DbContext) {}

  async getMessages(query: MessageQueryDto) {
    const { kind, page, seen } = query;

    const whereClauses: string[] = [];
    const values: any[] = [];

    if (kind !== undefined) {
      const kindClauses: string[] = [];
      ["notification", "chat_message", "system_message"].forEach((m) => {
        if (kind.includes(m)) {
          values.push(m);
          kindClauses.push(`m.kind = $${values.length}`);
        }
      });
      if (kindClauses.length) {
        whereClauses.push(`(${kindClauses.join(" OR ")})`);
      }
    }

    if (seen !== undefined) {
      values.push(seen);
      whereClauses.push(`m.seen = $${values.length}`);
    }

    values.push(page * this.PAGE_LIMIT); // LIMIT
    values.push(page * this.PAGE_LIMIT - this.PAGE_LIMIT); // OFFSET

    const where = whereClauses.length
      ? `AND ${whereClauses.join(" AND ")}`
      : "";

    const dbQuery = `
      SELECT m.*, COALESCE(u.first_name, 'System') AS sent_by
      FROM messages m
      LEFT JOIN users u ON m.by_user_id = u.auth_user_id
      WHERE (m.by_user_id IS NULL OR u.auth_user_id IS NOT NULL)
      AND m.for_user_id = get_current_auth_user_id() ${where}
      ORDER BY m.created_on DESC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    const messages = await this.dbContext.query(dbQuery, values);
    return messages.rows;
  }

  async markMessagesAsSeen(dto: MarkMessagesSeenDto) {
    const ids = dto.ids;
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ");
    const query = `
      UPDATE messages SET seen = true 
      WHERE for_user_id = get_current_auth_user_id() AND message_id IN (${placeholders})
    `;
    await this.dbContext.query(query, ids);
    return { message: "success" };
  }
}
