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
import {
  UpdeteAuthUserDto,
  LoginDto,
  VerifyDto,
  ForgotPasswordDto,
  SendPasswordResetEmailDto,
} from "../dto/auth.dto";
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
      const decoded = this.jwtService.verify<{
        id: number;
        email_verified: boolean;
      }>(code);

      if (decoded.id !== userId || decoded.email_verified !== true) {
        throw new HttpException(
          "Invalid token payload",
          HttpStatus.BAD_REQUEST,
        );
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
    if (!(await this.emailService.testConnection())) {
      throw new HttpException(
        "Error connecting to GmailClient",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const userId = req.user!.authUserId;
    const res = await pool.query("SELECT email FROM auth_users WHERE id = $1", [
      userId,
    ]);
    if (res.rowCount !== 1) {
      throw new HttpException("Error fetching user", HttpStatus.FORBIDDEN);
    }
    const email = res.rows[0].email;

    const code = this.jwtService.sign({ email_verified: true, id: userId });

    await this.emailService.sendVerificationEmail(email, code);

    return { success: true };
  }

  // POST /api/auth/send_password_reset_email
  @Post("send_password_reset_email")
  async send_password_reset_email(@Body() dto: SendPasswordResetEmailDto) {
    if (!(await this.emailService.testConnection())) {
      throw new HttpException(
        "Error connecting to GmailClient",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const email = dto.email;

    try {
      const res = await pool.query(
        "SELECT id FROM auth_users WHERE email = $1",
        [email],
      );
      const userId = res.rows[0].id;

      const code = this.jwtService.sign({ reset_password: true, id: userId });

      await this.emailService.sendPasswordResetEmail(email, code);
    } catch (e) {
      console.error("Error send email, returning success to no leak emails", e);
    } finally {
      return { success: true };
    }
  }

  // GET /api/auth/forgot_password
  @UseGuards(JwtAuthGuard)
  @Post("forgot_password")
  async forgot_password(
    @Req() req: Request,
    // @Res() res: Response,
    @Body() dto: ForgotPasswordDto,
  ) {
    const userId = req.user!.authUserId;
    const { code, newPassword } = dto;

    try {
      const decoded = this.jwtService.verify<{
        id: number;
        reset_password: boolean;
      }>(code);

      if (decoded.id !== userId || decoded.reset_password !== true) {
        throw new HttpException(
          "Invalid token payload",
          HttpStatus.BAD_REQUEST,
        );
      }

      return await this.authService.resetPassword(newPassword);
    } catch (err) {
      throw new HttpException(
        "Invalid or expired verification code",
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
