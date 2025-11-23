import { Injectable } from "@nestjs/common";
import { pool } from "../db/db";
import format = require("pg-format");

@Injectable()
export class EventsService {
  async getNotifications(auth_user_id: number) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      await client.query(format("SET LOCAL rls.authId = %L", auth_user_id));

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
      await client.query("ROLLBACK");
      console.error("Error with ws request", e);
    } finally {
      client.release();
    }
    return [];
  }

  async getConversations(auth_user_id: number) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      await client.query(format("SET LOCAL rls.authId = %L", auth_user_id));

      const res = await client.query(
        `
        SELECT by_user_id, u.first_name as by_first_name, content as latest_message, created_on as sent_on
        FROM (
            SELECT 
                m.by_user_id,
                m.content,
                m.created_on,
                ROW_NUMBER() OVER (
                    PARTITION BY m.by_user_id 
                    ORDER BY m.created_on DESC
                ) AS rn
            FROM messages m
            WHERE m.for_user_id = get_current_auth_user_id()
              AND m.kind = 'chat_message'
              AND m.seen = false
        ) sub
        JOIN users u ON u.auth_user_id = sub.by_user_id
        WHERE rn = 1;
        `,
      );
      return res.rows;
    } catch (e) {
      await client.query("ROLLBACK");
      console.error("Error with ws request", e);
    } finally {
      client.release();
    }
    return [];
  }
}
