import { Injectable, HttpException, HttpStatus } from "@nestjs/common";
import { pool } from "../db/db";
import { CreateUserDto, UpdateUserDto } from "../dto/user.dto";
import * as bcrypt from "bcrypt";
import { DatabaseError } from "pg";
import { DbContext } from "../db/db-context";

@Injectable()
export class UsersService {
  constructor(private readonly dbContext: DbContext) {}

  async create(createUserDto: CreateUserDto) {
    const { email, password, firstName, lastName } = createUserDto;
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      await pool.query("BEGIN"); // IF there is an error before COMMIT, postgress roles everything back.
      const step = await pool.query(
        `
        INSERT INTO auth_users (email, password)
        VALUES ($1, $2) RETURNING id`,
        [email, hashedPassword],
      );
      const authId = step.rows[0].id;
      await pool.query(`SET LOCAL rls.authId = '${authId}'`);
      await pool.query(
        `
        INSERT INTO users (auth_user_id, first_name, last_name)
        VALUES ($1, $2, $3)`,
        [authId, firstName, lastName],
      );
      await pool.query("COMMIT");
      // TODO could set the JWT token here, so the user is already logged in.
      return { message: "User created successfully" };
    } catch (error) {
      await pool.query("ROLLBACK");
      throw new HttpException(
        "Error creating user: " + (error as DatabaseError).message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findOne(authUserId: number) {
    const res = await this.dbContext.query(
      `
    SELECT u.*, fr.fame_rating
    FROM users u
    LEFT JOIN fame_ratings fr ON u.auth_user_id = fr.auth_user_id
    WHERE u.auth_user_id = $1
    `,
      [authUserId],
    );
    if (!res.rows.length) {
      throw new HttpException("User not found", HttpStatus.NOT_FOUND);
    }
    return res.rows[0];
  }

  async update(dto: UpdateUserDto) {
    const entries = Object.entries(dto).filter(([, v]) => v !== undefined);
    if (!entries.length) {
      throw new HttpException("Nothing to update", HttpStatus.BAD_REQUEST);
    }

    const sets: string[] = [];
    const values: any[] = [];
    entries.forEach(([key, val], i) => {
      const col = key.replace(/([A-Z])/g, "_$1").toLowerCase();
      sets.push(`${col} = $${i + 1}`);
      values.push(val);
    });

    const query = `
      UPDATE users
      SET ${sets.join(", ")}
      WHERE auth_user_id = get_current_auth_user_id()
      RETURNING *
    `;

    const res = await this.dbContext.query(query, values);
    if (!res.rows.length) {
      throw new HttpException("User not found", HttpStatus.NOT_FOUND);
    }
    this.updateLastConnected();
    return res.rows[0];
  }

  async updateLastConnected(authId? : number) {
    console.log("UPDATEING LAST CONNECTED");
    if(!authId) {
      await this.dbContext.query(
        `
        UPDATE users SET last_connect = $1 
        WHERE auth_user_id = get_current_auth_user_id()`,
        [new Date()],
      );
    } else {
      // Have to do this bullshit because the request wont have the authId and thus RLS fails
      const client = await pool.connect();
      await client.query("BEGIN");
      await client.query(
        `SET LOCAL rls.authId = '${authId}'`,
      );
      await client.query(
        `
        UPDATE users SET last_connect = $1 
        WHERE auth_user_id = $2
        `,
        [new Date(), authId],
      );
      await client.query("COMMIT");
    }
  }

  async remove(authUserId: number) {
    const result = await this.dbContext.query(
      `DELETE FROM auth_users WHERE id = $1 RETURNING *`,
      [authUserId],
    );

    if (!result.rows.length) {
      throw new HttpException("User not found", HttpStatus.NOT_FOUND);
    }
    return;
  }

  async findWithFilters(filters: {
    minAge?: number;
    maxAge?: number;
    minFame?: number;
    maxFame?: number;
    distance?: number;
    interests?: string[];
    page: number;
  }) {
    const { minAge, maxAge, minFame, maxFame, distance, interests, page } =
      filters;

    const whereClauses: string[] = [];
    const values: any[] = [];

    if (minAge !== undefined) {
      values.push(minAge);
      whereClauses.push(
        `EXTRACT(YEAR FROM AGE(current_date, birthday)) >= $${values.length}`,
      );
    }
    if (maxAge !== undefined) {
      values.push(maxAge);
      whereClauses.push(
        `EXTRACT(YEAR FROM AGE(current_date, birthday)) <= $${values.length}`,
      );
    }

    if (distance !== undefined) {
      const locRes = await this.dbContext.query(
        `SELECT location FROM users WHERE auth_user_id = get_current_auth_user_id()`,
      );
      if (!locRes.rows.length || !locRes.rows[0].location) {
        throw new HttpException(
          "User location not set",
          HttpStatus.BAD_REQUEST,
        );
      }
      const p = locRes.rows[0].location;
      values.push(+p.x);
      values.push(+p.y);
      values.push(distance);
      whereClauses.push(
        `point ($${values.length - 2}, $${values.length - 1}) <@> location <= $${values.length}`,
      );
    }

    if (interests && interests.length > 0) {
      const interestQuery = interests.join(" ");
      values.push(interestQuery);
      whereClauses.push(
        `to_tsvector('english', array_to_string(interests, ' ')) @@ plainto_tsquery('english', $${values.length})`,
      );
    }

    if (minFame !== undefined) {
      values.push(minFame);
      whereClauses.push(`fame_ratings.fame_rating >= $${values.length}`);
    }
    if (maxFame !== undefined) {
      values.push(maxFame);
      whereClauses.push(`fame_ratings.fame_rating <= $${values.length}`);
    }

    const PAGE_LIMIT = 10;

    values.push(page * PAGE_LIMIT); // LIMIT
    values.push(page * PAGE_LIMIT - PAGE_LIMIT); // OFFSET

    const where = whereClauses.length
      ? `AND ${whereClauses.join(" AND ")}`
      : "";
    const query = `SELECT * FROM users 
    JOIN fame_ratings ON users.auth_user_id = fame_ratings.auth_user_id
    WHERE users.auth_user_id != get_current_auth_user_id() ${where}
    LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    const result = await this.dbContext.query(query, values);
    return result.rows;
  }
}
