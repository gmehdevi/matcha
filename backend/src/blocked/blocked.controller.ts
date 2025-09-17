import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";
import { BlockDto } from "../dto/user.dto";
import { pool } from "../db/db";
import format = require("pg-format");

@Controller("blocked")
export class BlockedController {
  // POST /api/blocked/:id
  @UseGuards(JwtAuthGuard)
  @Post(":id")
  async block(
    @Param("id", ParseIntPipe) id: string,
    @Req() req: Request,
    @Body() dto: BlockDto,
  ) {
    if (
      !(
        req.user &&
        req.user.authUserId &&
        typeof req.user.authUserId == "number"
      )
    ) {
      throw new HttpException("Missing auth id", HttpStatus.FORBIDDEN);
    }

    const status = dto.status || "blocked";
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(format("SET LOCAL rls.authId = %L", req.user.authUserId));

      const emoji = status === "blocked" ? "🚫" : "📢";
      const content = `${emoji} Someone has ${status} your profile`;

      await client.query(
        "INSERT INTO blocked (blocker_id, blocked_id, status) VALUES ($1, $2, $3)",
        [req.user.authUserId, id, status],
      );

      await client.query(
        "INSERT INTO messages (for_user_id, kind, content) VALUES ($1, $2, $3)",
        [id, "system_message", content],
      );

      await client.query("COMMIT;");
      return { message: "success" };
    } catch (error) {
      await client.query("ROLLBACK;");
      throw error;
    } finally {
      client.release();
    }
  }
}
