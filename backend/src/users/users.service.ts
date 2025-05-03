import { Injectable, HttpException, HttpStatus, PayloadTooLargeException } from '@nestjs/common';
import { pool } from '../db/db';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseError } from 'pg';
import { DbContext } from '../db/db-context';

@Injectable()
export class UsersService {
  constructor(private readonly dbContext: DbContext) {}

  async create(createUserDto: CreateUserDto) {
    const { email, password, firstName, lastName } = createUserDto;
    const hashedPassword = await bcrypt.hash(password, 10);
    const sessionToken = uuidv4(); // not used
    try {
      await pool.query("BEGIN"); // IF there is an error before COMMIT, postgress roles everything back.
      const step = await pool.query(`
        INSERT INTO auth_users (email, password, session_token)
        VALUES ($1, $2, $3) RETURNING id`,
        [email, hashedPassword, sessionToken]);
      const authId = step.rows[0].id;
      await pool.query(`SET LOCAL rls.authId = '${authId}'`);
      await pool.query(`
        INSERT INTO users (auth_user_id, first_name, last_name)
        VALUES ($1, $2, $3)`, [authId, firstName, lastName]);
      await pool.query("COMMIT");
      // TODO could set the JWT token here, so the user is already logged in.
      return { message: 'User created successfully' };
    } catch (error) {
      await pool.query('ROLLBACK');
      throw new HttpException(
        'Error creating user: ' + (error as DatabaseError).message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findOne(authUserId: number) {
    const res = await pool.query('SELECT * FROM users WHERE auth_user_id == $1', [authUserId]);
    if (!res.rows.length) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }
    return res.rows[0];
  }

  async findAll() {
    const res = await this.dbContext.query(`SELECT * FROM users`);
    return res.rows;
  }

  async update(authUserId: number, updateUserDto: UpdateUserDto) {
    const entries = Object.entries(updateUserDto).filter(([_, v]) => v !== undefined);
    if (!entries.length) {
      throw new HttpException('Nothing to update', HttpStatus.BAD_REQUEST);
    }
    const sets: string[] = [];
    const values: any[] = [authUserId];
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

  async remove(authUserId: number) {
    const res = await pool.query(`DELETE FROM users WHERE id = $1 RETURNING *`, [authUserId]);
    return res.rows[0];
  }
}
