import {
  Controller,
  Post,
  Body,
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
import { ChangePasswordDto, LoginDto } from "../dto/user.dto";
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
  async login(@Body() body: LoginDto) {
    const res = await this.authService.login(body);
    this.usersService.updateLastConnected(res.sub);
    return { success: true, token: res.token };
  }

  // GET /api/auth/me
  @UseGuards(AuthGuard("jwt"))
  @Get("me")
  async me(@Req() req: Request) {
    return this.usersService.findOne(req.user!.authUserId);
  }

  // POST /api/auth/change-password
  @UseGuards(AuthGuard("jwt"))
  @Post("change-password")
  async changePassword(@Req() req: Request, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(
      req.user!.authUserId,
      dto.oldPassword,
      dto.newPassword,
    );
  }

  // DELETE /api/auth/me
  @UseGuards(AuthGuard("jwt"))
  @Delete("me")
  async deleteMe(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response, // TODO : figure out wht this
  ) {
    const authUserId = req.user!.authUserId;
    console.log("DELETE /auth/me: authUserId=", authUserId);
    await this.usersService.remove(authUserId);
    res.status(HttpStatus.NO_CONTENT);
  }
}
