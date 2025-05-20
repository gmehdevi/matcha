import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";
import { RelationDto } from "../dto/user.dto";
import { pool } from "../db/db";

@Controller("relations")
export class RelationsController {
  constructor(private readonly dbContext: DbContext) {}

  // POST /api/relations/:id
  @UseGuards(JwtAuthGuard)
  @Post(":id")
  async like(
    @Param("id") id: string,
    @Req() req: Request,
    @Body() dto: RelationDto,
  ) {
    const status = dto.status || "viewed";
    const client = await pool.connect();

    if (
      !(
        req.user &&
        req.user.authUserId &&
        typeof req.user.authUserId == "number"
      )
    ) {
      throw new HttpException("Missing auth id", HttpStatus.FORBIDDEN);
    }
    try {
      await client.query("BEGIN");
      await client.query(`SET LOCAL rls.authId = '${req.user.authUserId}'`);

      const resUser = await client.query(
        "SELECT first_name FROM users WHERE $1 = users.auth_user_id",
        [req.user.authUserId],
      );
      if (!resUser.rows.length) {
        throw new HttpException("User not found", HttpStatus.NOT_FOUND);
      }
      const user = resUser.rows[0];
      const emoji =
        status === "liked" ? "❤️" : status === "viewed" ? "👀" : "💔";
      const content = `${emoji} ${user.first_name} ${status} your profile`;

      await client.query(
        "INSERT INTO relations (liker_id, liked_id, status) VALUES ($1, $2, $3)",
        [req.user!.authUserId, id, status],
      );

      const query =
        status === "unliked"
          ? `INSERT INTO messages (for_user_id, kind, content) VALUES ($1, $2, $3)`
          : `INSERT INTO messages (by_user_id, for_user_id, kind, content) VALUES ($1, $2, $3, $4)`;
      const values =
        status === "unliked"
          ? [req.user.authUserId, id, "notification", content]
          : [req.user.authUserId, id, "notification", content];

      await this.dbContext.query(query, values);

      await client.query("COMMIT");
      return { message: "success" };
    } catch (error) {
      await client.query("ROLLBACK");
      // with still go to finally
      throw error;
    } finally {
      client.release();
    }
  }
}
