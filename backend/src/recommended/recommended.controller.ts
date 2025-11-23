import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Req,
  UseGuards,
} from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";

@Controller("recommended")
export class RecommendedController {
  constructor(private readonly dbContext: DbContext) {}

  // Get /api/recommended
  @UseGuards(JwtAuthGuard)
  @Get()
  async recommended(@Req() req: Request) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }

    const res = await this.dbContext.query(
      `
      SELECT fv.fame_rating, users.* FROM users
      JOIN get_users_match_score_to($1) as m ON users.auth_user_id = m.auth_user_id
      JOIN fame_view as fv ON users.auth_user_id = fv.auth_user_id
      ORDER BY match_score DESC
      LIMIT 5
      `,
      [req.user.authUserId],
    );
    return res.rows;
  }
}
