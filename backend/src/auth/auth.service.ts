import {
  Injectable,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from "@nestjs/common";
import { pool } from "../db/db";
import * as bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";
import { UpdeteAuthUserDto } from "../dto/auth.dto";

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async validateUser({
    email,
    authId,
    password,
  }: {
    email?: string;
    authId?: number;
    password: string;
  }) {
    // console.log(
    //   `Validating user with email: ${email}, authId: ${authId}, password: ${password}`,
    // );
    const result =
      email !== undefined
        ? await pool.query(
            "SELECT id, password FROM auth_users WHERE email = $1",
            [email],
          )
        : authId !== undefined
          ? await pool.query(
              "SELECT id, password FROM auth_users WHERE id = $1",
              [authId],
            )
          : null;
    if (result == null || result.rowCount == 0) {
      throw new HttpException("Invalid credentials", HttpStatus.UNAUTHORIZED);
    }
    const authUser = result.rows[0];
    const valid = await bcrypt.compare(password, authUser.password);
    if (!valid) {
      throw new HttpException("Invalid credentials", HttpStatus.UNAUTHORIZED);
    }
    return {
      sub: authUser.id,
      email: authUser.email,
    };
  }

  async login(body: any) {
    const { email, password } = body;
    if (!email || !password) {
      throw new UnauthorizedException();
    }
    const payload = await this.validateUser({ email, password });
    return { token: this.jwtService.sign(payload), sub: payload.sub };
  }

  async updateAuthUser(authId: number, dto: UpdeteAuthUserDto) {
    const entries = Object.entries(dto).filter(([, v]) => v !== undefined);
    if (!entries.length) {
      throw new HttpException("Nothing to update", HttpStatus.BAD_REQUEST);
    }
    try {
      await this.validateUser({ authId, password: dto.oldPassword });
    } catch (_) {
      throw new HttpException("Password is incorrect", HttpStatus.UNAUTHORIZED);
    }

    const setClauses: string[] = [];
    const values: any[] = [];

    values.push(authId);

    if (dto.newEmail) {
      values.push(dto.newEmail);
      setClauses.push(`email = $${values.length}`);
    }

    if (dto.newPassword) {
      values.push(await bcrypt.hash(dto.newPassword, 10));
      setClauses.push(`password = $${values.length}`);
    }

    await pool.query(
      `
      UPDATE auth_users SET ${setClauses.join(", ")}
      WHERE id = $1`,
      values,
    );
    return {
      success: true,
      message: `User credentials updated successfully`,
    };
  }

  async resetPassword(newPassword: string, authId: number) {
    await pool.query(`UPDATE auth_users SET password = $1 WHERE id = $2`, [
      await bcrypt.hash(newPassword, 10),
      authId,
    ]);
    return {
      success: true,
      message: `Password reset successfully`,
    };
  }

  async isEmailVerified(authId: number) {
    const res = await pool.query(
      "SELECT u.verified FROM auth_users u WHERE u.id = $1",
      [authId],
    );
    if (res == null || res.rowCount !== 1) {
      throw new HttpException("Invalid credentials", HttpStatus.UNAUTHORIZED);
    }
    return res.rows[0].verified === true;
  }

  async verifyEmail(authId: number) {
    await pool.query("UPDATE auth_users SET verified = true WHERE id = $1", [
      authId,
    ]);
  }
}
