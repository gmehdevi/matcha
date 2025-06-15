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
  Put,
  HttpException,
  Query,
  ValidationPipe,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import { UpdeteAuthUserDto, LoginDto, VerifyDto } from "../dto/auth.dto";
import { Request, Response } from "express";
import "../auth/auth-user.types";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { JwtService } from "@nestjs/jwt";
import { EmailService } from "./email.service";
import { pool } from "../db/db";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  // POST /api/auth/login
  @Post("login")
  async login(@Body() body: LoginDto) {
    try {
      const res = await this.authService.login(body);
      this.usersService.updateLastConnected(res.sub);
      if ((await this.authService.isEmailVerified(res.sub)) === false) {
        return {
          success: false,
          token: res.token,
          id: res.sub,
          mustVerify: true,
        };
      }
      return { success: true, token: res.token, id: res.sub };
    } catch {
      throw new HttpException("Error logging in", HttpStatus.UNAUTHORIZED);
    }
  }

  // GET /api/auth/me
  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@Req() req: Request) {
    const user = req.user!.authUserId;
    if ((await this.authService.isEmailVerified(user)) === false) {
      return { mustVerify: true };
    }
    return this.usersService.findOne(user);
  }

  // PUT /api/auth/me
  @UseGuards(JwtAuthGuard)
  @Put("me")
  async changePassword(@Req() req: Request, @Body() dto: UpdeteAuthUserDto) {
    return await this.authService.updateAuthUser(req.user!.authUserId, dto);
  }

  // DELETE /api/auth/me
  @UseGuards(JwtAuthGuard)
  @Delete("me")
  async deleteMe(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const authUserId = req.user!.authUserId;
    console.log("DELETE /auth/me: authUserId=", authUserId);
    await this.usersService.remove(authUserId);
    res.status(HttpStatus.NO_CONTENT);
  }

  // GET /api/auth/verify
  @UseGuards(JwtAuthGuard)
  @Post("verify")
  async verify(
    @Req() req: Request,
    // @Res() res: Response,
    @Query(new ValidationPipe({ transform: true })) params: VerifyDto,
  ) {
    const userId = req.user!.authUserId;
    const code = params.code;

    if (!process.env.PRODUCTION && code === "dev_mode_override") {
      this.authService.verifyEmail(userId);
      return { success: true };
    }

    try {
      const decoded = this.jwtService.verify<{ id: number; verified: boolean }>(
        code,
      );

      if (decoded.id !== userId || decoded.verified !== true) {
        throw new Error("Invalid token payload");
      }

      this.authService.verifyEmail(userId);
      return { success: true };
    } catch (err) {
      throw new HttpException(
        "Invalid or expired verification code",
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // POST /api/auth/send_verification_email
  @UseGuards(JwtAuthGuard)
  @Post("send_verification_email")
  async send_verification_email(@Req() req: Request) {
    console.log("email should be sent");

    if (!(await this.emailService.testConnection())) {
      throw new HttpException(
        "Error connecting to GmailClient",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const userId = req.user!.authUserId;
    const res = await pool.query("SELECT email FROM auth_users WHERE id = $1", [userId]);
    if (res.rowCount !== 1) {
      throw new HttpException("Error fetching user", HttpStatus.FORBIDDEN);
    }
    const email = res.rows[0].email;
    console.log("EMAIL to send to", email);

    await this.emailService.sendVerificationEmail(email, "JAJA");

    return { success: true };
  }
}
