import { Controller, Get, UseGuards, Req } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Request } from "express";
import "../auth/auth-user.types";
import { DbContext } from "../db/db-context";

@Controller("tags")
export class TagsController {
  constructor(private readonly db: DbContext) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async findAll(@Req() req: Request) {
    if (
      !(
        req.user &&
        req.user.authUserId &&
        typeof req.user.authUserId === "number"
      )
    ) {
      return [];
    }

    const res = await this.db.query(
      `SELECT tag, COUNT(*) AS freq
       FROM (
         SELECT unnest(interests) AS tag
         FROM users
         WHERE interests IS NOT NULL
       ) t
       WHERE tag IS NOT NULL
       GROUP BY tag
       ORDER BY freq DESC`,
    );
    return res.rows.map((r) => r.tag);
  }
}
