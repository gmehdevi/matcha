import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { EventsGateway } from "../events/events.gateway";
import { pool } from "../db/db";
import { PoolClient } from "pg";

@Injectable()
export class PostgresListenerService implements OnModuleInit, OnModuleDestroy {
  private client: PoolClient | null = null;

  constructor(private readonly gateway: EventsGateway) {}

  async onModuleInit() {
    this.client = await pool.connect();
    await this.client.query("LISTEN new_message");

    this.client.on("notification", async (msg) => {
      if (msg.channel === "new_message") {
        const data = JSON.parse(msg.payload || "{}");
        const { for_user_id } = data;

        // console.log("🚀  New message for user", for_user_id, data);

        this.gateway.sendMessageToUser(for_user_id, data);
      }
    });


    this.client.on("error", (err) => {
      console.error("❌  Postgres LISTEN client error:", err);
    });

    console.log("✅  Postgres listener started");
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.query("UNLISTEN new_message");
      this.client.release(); // important: returns client to pool
      console.log("❎  Postgres listener stopped");
    }
  }
}
