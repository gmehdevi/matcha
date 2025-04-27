import { Injectable, HttpException, HttpStatus, PayloadTooLargeException } from '@nestjs/common';
import { pool } from '../db';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseError } from 'pg';

@Injectable()
export class UsersService {
  async create(createUserDto: CreateUserDto) {
    const { email, password, firstName, lastName } = createUserDto;
    const hashedPassword = await bcrypt.hash(password, 10);
    const sessionToken = uuidv4();
    try {
      await pool.query("BEGIN");
      await pool.query(`SET LOCAL rls.email = '${email}'`);
      await pool.query(`SET LOCAL rls.session_token = '${sessionToken}'`);
      await pool.query(`
        WITH inserted_auth_user AS (
          INSERT INTO auth_users (email, password, session_token)
          VALUES ($1, $2, $3)
          RETURNING id
        )
        INSERT INTO users (auth_user_id, first_name, last_name)
        VALUES ((SELECT id FROM inserted_auth_user), $4, $5);
        `, [email, hashedPassword, sessionToken, firstName, lastName]);
      await pool.query("COMMIT");
      return { message: 'User created successfully' };
    } catch (error) {
      await pool.query('ROLLBACK');
      throw new HttpException(
        'Error creating user: ' + (error as DatabaseError).message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
     
    const exists = await pool.query('SELECT id FROM auth_users WHERE email = $1', [email]);
    if (exists.rows.length) {
      throw new HttpException('Email already exists', HttpStatus.BAD_REQUEST);
    }
    const hashed = await bcrypt.hash(password, 10);
    const authRes = await pool.query(
      `INSERT INTO auth_users (email, password, session_token)
       VALUES ($1, $2, $3) RETURNING id`,
      [email, hashed, uuidv4()],
    );
    const authUserId = authRes.rows[0].id;

    const userRes = await pool.query(
      `INSERT INTO users (auth_user_id, first_name, last_name)
       VALUES ($1, $2, $3) RETURNING *`,
      [authUserId, firstName, lastName],
    );
    return userRes.rows[0];
  }

  async findOne(userId: number) {
    const res = await pool.query(
      `SELECT u.*, au.email
       FROM users u JOIN auth_users au ON u.auth_user_id = au.id
       WHERE u.id = $1`,
      [userId],
    );
    if (!res.rows.length) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }
    return res.rows[0];
  }

  async findAll() {
    const res = await pool.query(
      `SELECT u.*, au.email
       FROM users u JOIN auth_users au ON u.auth_user_id = au.id`,
    );
    return res.rows;
  }

  async update(userId: number, updateUserDto: UpdateUserDto) {
    const entries = Object.entries(updateUserDto).filter(([_, v]) => v !== undefined);
    if (!entries.length) {
      throw new HttpException('Nothing to update', HttpStatus.BAD_REQUEST);
    }
    const sets: string[] = [];
    const values: any[] = [userId];
    entries.forEach(([key, val], idx) => {
      // camelCase → snake_case
      const column = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      sets.push(`${column} = $${idx + 2}`);
      values.push(val);
    });
    const query = `
      UPDATE users
      SET ${sets.join(', ')}
      WHERE id = $1
      RETURNING *
    `;
    const res = await pool.query(query, values);
    if (!res.rows.length) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }
    return res.rows[0];
  }

  async remove(userId: number) {
    const res = await pool.query(`DELETE FROM users WHERE id = $1 RETURNING *`, [userId]);
    return res.rows[0];
  }
}
