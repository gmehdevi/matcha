// backend/src/auth/auth.service.ts
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { pool } from '../db';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(body: any): Promise<string> {
    const { email, password } = body;
    const result = await pool.query(
      'SELECT * FROM auth_users WHERE email = $1',
      [email]
    );
    if (result.rows.length === 0) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    const authUser = result.rows[0];
    const valid = await bcrypt.compare(password, authUser.password);
    if (!valid) {
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    // Fetch first name for payload
    const userRes = await pool.query(
      'SELECT first_name FROM users WHERE auth_user_id = $1',
      [authUser.id]
    );
    const firstName = userRes.rows[0]?.first_name;
    const payload = {
      sub: authUser.id,
      email: authUser.email,
      firstName,
    };
    return this.jwtService.sign(payload);
  }

  async changePassword(
    userId: number,
    oldPassword: string,
    newPassword: string
  ): Promise<void> {
    // 1) Fetch the auth_user
    const result = await pool.query(
      'SELECT * FROM auth_users WHERE id = $1',
      [userId]
    );
    if (result.rows.length === 0) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }
    const authUser = result.rows[0];
    // 2) Verify old password
    const valid = await bcrypt.compare(oldPassword, authUser.password);
    if (!valid) {
      throw new HttpException('Old password is incorrect', HttpStatus.BAD_REQUEST);
    }
    // 3) Hash and update to new password
    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE auth_users SET password = $1 WHERE id = $2',
      [hashed, userId]
    );
  }
}
