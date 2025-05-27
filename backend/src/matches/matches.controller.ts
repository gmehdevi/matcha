import { Controller, Get, UseGuards } from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("matches")
export class MatchesController {
  constructor(private readonly dbContext: DbContext) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async matches() {
    const res = await this.dbContext.query(`SELECT * FROM get_user_matches()`);

    return res.rows;
  }
}
