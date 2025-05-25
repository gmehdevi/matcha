import { Injectable } from "@nestjs/common";
import { pool } from "../db/db";

@Injectable()
export class EventsService {
  async getNotifications(auth_user_id: number) {
    const client = await pool.connect();

    try {
      client.query("BEGIN");

      await client.query(`SET LOCAL rls.authId = '${auth_user_id}'`);

      const res = await client.query(
        `
        SELECT m.*, COALESCE(u.first_name, 'System') AS sent_by
        FROM messages m
        LEFT JOIN users u ON m.by_user_id = u.auth_user_id
        WHERE (m.by_user_id IS NULL OR u.auth_user_id IS NOT NULL)
        AND m.for_user_id = get_current_auth_user_id()
        AND (m.kind = 'notification' OR m.kind = 'system_message')
        AND m.seen = false
        ORDER BY m.created_on DESC
        LIMIT 10
        `,
      );
      return res.rows;
    } catch (e) {
      client.query("ROLLBACK");
      console.error("Error with ws request", e);
    } finally {
      client.release();
    }
    return [];
  }
}
