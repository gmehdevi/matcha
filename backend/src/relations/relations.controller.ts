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
import format = require("pg-format");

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
    if (
      !(
        req.user &&
        req.user.authUserId &&
        typeof req.user.authUserId == "number"
      )
    ) {
      throw new HttpException("Missing auth id", HttpStatus.FORBIDDEN);
    }

    const status = dto.status || "viewed";
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(format("SET LOCAL rls.authId = %L", req.user.authUserId));

      //disallow interact without a profile picture
      const profileCheck = await client.query(
        `SELECT profile FROM users WHERE auth_user_id = get_current_auth_user_id() LIMIT 1`,
      );
      if (
        profileCheck.rowCount !== 1 ||
        profileCheck.rows[0].profile === null ||
        profileCheck.rows[0].profile === ""
      ) {
        await client.query("ROLLBACK");
        throw new HttpException(
          "Add a profile picture before interacting with other users",
          HttpStatus.FORBIDDEN,
        );
      }

      // TODO when scrolling around viewing profiles, it's constantly posting viewed and this is overwriting the status!
      const res = await client.query(
        `INSERT INTO relations (liker_id, liked_id, status) VALUES ($1, $2, $3)
        ON CONFLICT(liker_id, liked_id)
        DO UPDATE SET status = EXCLUDED.status
        WHERE (relations.status NOT IN ('liked', 'unliked') OR EXCLUDED.status != 'viewed')
          AND relations.status IS DISTINCT FROM EXCLUDED.status
        RETURNING *`,
        [req.user!.authUserId, id, status],
      );

      if (res.rowCount === 0) {
        await client.query("COMMIT;");
        return { message: "success" };
      }

      const emoji =
        status === "liked" ? "❤️" : status === "viewed" ? "👀" : "💔";

      const content = `${emoji} ${status} your profile`;

      const query = `
        INSERT INTO messages (by_user_id, for_user_id, kind, content) VALUES ($1, $2, $3, $4)`;
      const values = [req.user.authUserId, id, "notification", content];

      await client.query(query, values);

      if (status === "liked") {
        const mutualLike = await client.query(
          `
        SELECT 1 FROM matches_view mv
          WHERE (
            (mv.user1_id = $1 AND mv.user2_id = $2) OR
            (mv.user1_id = $2 AND mv.user2_id = $1)
          )`,
          [id, req.user!.authUserId],
        );

        if (mutualLike.rowCount === 1) {
          const mutual = `💞 matched with you`;
          await client.query(query, [
            req.user.authUserId,
            id,
            "notification",
            mutual,
          ]);
          await client.query(query, [
            id,
            req.user.authUserId,
            "notification",
            mutual,
          ]);
        }
      }

      await client.query("COMMIT;");
      return { message: "success" };
    } catch (error) {
      await client.query("ROLLBACK;");
      // with still go to finally
      throw error;
    } finally {
      client.release();
    }
  }
}
