import {
  Controller,
  Get,
  Param,
  UseGuards,
} from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import "../auth/auth-user.types";

@Controller("fame")
export class FameController {
  constructor(private readonly dbContext: DbContext) {}

  // GET /api/fame/:id
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  async fame(
    @Param("id") id: string,
  ) {
    const res = await this.dbContext.query(
      "SELECT fame_rating from fame_ratings WHERE auth_user_id = $1",
      [id],
    );
    return { fame: res.rows[0] };
  }
}
