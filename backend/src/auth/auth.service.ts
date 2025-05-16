import {
  Injectable,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from "@nestjs/common";
import { pool } from "../db/db";
import * as bcrypt from "bcrypt";
import { JwtService } from "@nestjs/jwt";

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

  async changePassword(
    authId: number,
    oldPassword: string,
    newPassword: string,
  ) {
    try {
      await this.validateUser({ authId, password: oldPassword });
    } catch (_) {
      throw new HttpException(
        "Old password is incorrect",
        HttpStatus.BAD_REQUEST,
      );
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE auth_users SET password = $1 WHERE id = $2", [
      hashed,
      authId,
    ]);
  }
}
