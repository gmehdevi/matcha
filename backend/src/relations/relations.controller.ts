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

@Controller("relations")
export class RelationsController {
  constructor(private readonly dbContext: DbContext) {}

  // POST /api/relations/:id
  @UseGuards(JwtAuthGuard)
  @Post(":id")
  async block(
    @Param("id") id: string,
    @Req() req: Request,
    @Body() dto: BlockDto
  ) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND
      );
    }

    await this.dbContext.query(
      "INSERT INTO relations (liker_id, liked_id, status) VALUES ($1, $2, $3)",
      [req.user.authUserId, id, dto.status || "viewed"]
    );
    return { message: "success" };
  }
}
