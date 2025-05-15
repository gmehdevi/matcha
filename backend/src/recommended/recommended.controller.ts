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
import { BlockDto } from "../dto/user.dto";

@Controller("recommended")
export class RecommendedController {
  constructor(private readonly dbContext: DbContext) {}

  // POST /api/relations/:id
  @UseGuards(JwtAuthGuard)
  @Post(":id")
  async recommended(
    @Param("id") id: string,
    @Req() req: Request,
    @Body() dto: BlockDto,
  ) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }

    const res = await this.dbContext.query(
      `
WITH current_user_id AS $1,
seen_users AS (
  SELECT liked_id
  FROM relations
  WHERE liker_id = (SELECT id FROM current_user_id)
),
users_who_viewed_me AS (
  SELECT liker_id
  FROM relations
  WHERE liked_id = (SELECT id FROM current_user_id)
),
candidates AS (
  SELECT u.*
  FROM users u
  WHERE u.auth_user_id != (SELECT id FROM current_user_id) -- exclude self
    AND u.auth_user_id NOT IN (SELECT liked_id FROM seen_users) -- not already seen
)
SELECT
  c.*,
  CASE WHEN c.auth_user_id IN (SELECT liker_id FROM users_who_viewed_me)
       THEN 1 ELSE 0 END AS viewed_me_first
FROM candidates c
ORDER BY viewed_me_first DESC, c.last_connect DESC NULLS LAST
LIMIT 5;
`,
      [req.user.authUserId],
    );
    return res.rows;
  }
}
