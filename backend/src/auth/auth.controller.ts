import {
  Controller,
  Post,
  Body,
  HttpException,
  HttpStatus,
  UseGuards,
  Get,
  Req,
  Res,
  Delete,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthGuard } from "@nestjs/passport";
import { UsersService } from "../users/users.service";
import { ChangePasswordDto } from "../dto/user.dto";
import { Request, Response } from "express";
import "../auth/auth-user.types";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  // POST /api/auth/login
  @Post("login")
  async login(@Body() body: any) {
    try {
      const res = await this.authService.login(body);
      this.usersService.updateLastConnected(res.sub);
      return { success: true, token: res.token };
    } catch (error) {
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.UNAUTHORIZED);
      }
      throw new HttpException(
        "Unknown error",
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // GET /api/auth/me
  @UseGuards(AuthGuard("jwt"))
  @Get("me")
  async me(@Req() req: Request) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    return this.usersService.findOne(req.user.authUserId);
  }

  // POST /api/auth/change-password
  @UseGuards(AuthGuard("jwt"))
  @Post("change-password")
  async changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    try {
      await this.authService.changePassword(
        req.user.authUserId,
        dto.oldPassword,
        dto.newPassword,
      );
      return { success: true };
    } catch (error) {
      if (error instanceof Error) {
        throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
      }
      throw new HttpException(
        "Unknown error",
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // DELETE /api/auth/me
  @UseGuards(AuthGuard("jwt"))
  @Delete("me")
  async deleteMe(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response, // TODO : figure out wht this
  ) {
    if (!req.user || !req.user.authUserId) {
      throw new HttpException(
        `User id ${req.user?.authUserId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    const authUserId = req.user.authUserId;
    console.log("DELETE /auth/me: authUserId=", authUserId);
    await this.usersService.remove(authUserId);
    res.status(HttpStatus.NO_CONTENT);
  }
}
