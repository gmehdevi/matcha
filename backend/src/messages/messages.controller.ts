import { Controller, Get, UseGuards } from "@nestjs/common";
import { DbContext } from "../db/db-context";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("messages")
export class MessagesController {
  constructor(private readonly dbContext: DbContext) {}

  // GET /api/messages/
  @UseGuards(JwtAuthGuard)
  @Get("/")
  async messages() {
    const messages = await this.dbContext.query(
      "SELECT * FROM messages m WHERE m.for_user_id = get_current_auth_user_id()",
    );
    return messages.rows;
  }
}
/*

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

  */
