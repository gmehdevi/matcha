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
import { RelationDto } from "../dto/user.dto";
import { pool } from "../db/db";

@Controller("relations")
export class RelationsController {
  // POST /api/relations/:id
  @UseGuards(JwtAuthGuard)
  @Post(":id")
  async like(
    @Param("id", ParseIntPipe) id: string,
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

      // TODO when scrolling around viewing profiles, it's constantly posting viewed and this is overwriting the status!
      await client.query(
        `INSERT INTO relations (liker_id, liked_id, status) VALUES ($1, $2, $3)
        ON CONFLICT(liker_id, liked_id)
        DO UPDATE SET status = EXCLUDED.status
        WHERE relations.status NOT IN ('liked', 'unliked') OR EXCLUDED.status != 'viewed'`,
        [req.user!.authUserId, id, status],
      );

      const query = `
        INSERT INTO messages (by_user_id, for_user_id, kind, content) VALUES ($1, $2, $3, $4)`;
      const values = [req.user.authUserId, id, "notification", content];

      // TODO : check if seond like if yes, also insret mutual like message
      // do for both users

      // console.log("MESSAGES QUERY", query, values);

      await client.query(query, values);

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
