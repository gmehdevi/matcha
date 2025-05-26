import { Controller, Get, UseGuards } from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("matches")
export class MatchesController {
  constructor(private readonly dbContext: DbContext) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async matches() {
    const res = await this.dbContext.query(`
      SELECT u.auth_user_id, u.first_name
      FROM matches_view m
      JOIN users u 
        ON u.auth_user_id = 
          CASE 
            WHEN m.user1_id = get_current_auth_user_id() THEN m.user2_id
            WHEN m.user2_id = get_current_auth_user_id() THEN m.user1_id
          END
      WHERE m.user1_id = get_current_auth_user_id()
         OR m.user2_id = get_current_auth_user_id()
        `);

    return res.rows;
  }
}
