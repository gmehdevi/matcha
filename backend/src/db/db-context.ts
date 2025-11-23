import { pool } from "./db";
import { Injectable, Scope, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import { Request } from "express";
import "../auth/auth-user.types";
import format = require("pg-format");

@Injectable({ scope: Scope.REQUEST })
export class DbContext {
  constructor(@Inject(REQUEST) private readonly request: Request) {}

  /**
   * Execute a query with the current user's auth_id set for RLS
   * @param text SQL query text
   * @param params Query parameters
   * @returns Query result
   */
  async query(text: string, params: any[] = []) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      if (
        this.request.user &&
        this.request.user.authUserId &&
        typeof this.request.user.authUserId == "number"
      ) {
        // console.log("AUTHUSERID", this.request.user.authUserId);
        // console.log("MAKING QUERY", text);
        await client.query(format("SET LOCAL rls.authId = %L", this.request.user.authUserId));
      }

      // console.log("QUERY", text);
      // console.log("PARAMS", params);
      const result = await client.query(text, params);

      await client.query("COMMIT;");

      return result;
    } catch (error) {
      await client.query("ROLLBACK;");
      // with still go to finally
      // console.log("callback for error");
      throw error;
    } finally {
      // console.log("release called!");
      client.release();
    }
  }
}
