import { Injectable, HttpException, HttpStatus } from "@nestjs/common";
import { pool } from "../db/db";
import { UpdateUserDto, UserQueryDto } from "../dto/user.dto";
import { CreateAccountDto } from "../dto/auth.dto";
import * as bcrypt from "bcrypt";
import { DbContext } from "../db/db-context";

@Injectable()
export class UsersService {
  constructor(private readonly dbContext: DbContext) {}

  async create(createUserDto: CreateAccountDto) {
    const { email, password, firstName, lastName } = createUserDto;
    const hashedPassword = await bcrypt.hash(password, 10);
    const client = await pool.connect();
    try {
      await client.query("BEGIN"); // IF there is an error before COMMIT, postgress roles everything back.
      const step = await client.query(
        `
        INSERT INTO auth_users (email, password)
        VALUES ($1, $2) RETURNING id`,
        [email, hashedPassword],
      );
      const authId = step.rows[0].id;
      await client.query(`SET LOCAL rls.authId = '${authId}'`);
      await client.query(
        `
        INSERT INTO users (auth_user_id, first_name, last_name)
        VALUES ($1, $2, $3)`,
        [authId, firstName, lastName],
      );
      await client.query("COMMIT;");
      // TODO could set the JWT token here, so the user is already logged in.
      return { message: "User created successfully" };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async findOne(authUserId: number) {
    const res = await this.dbContext.query(
      `
    SELECT u.*, fv.fame_rating
    FROM users u
    LEFT JOIN fame_view fv ON u.auth_user_id = fv.auth_user_id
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
      if (col === "location") {
        values.push(`(${val.x}, ${val.y})`);
      } else {
        values.push(val);
      }
    });

    const query = `
      UPDATE users
      SET ${sets.join(", ")}
      WHERE auth_user_id = get_current_auth_user_id()
      RETURNING *
    `;

    const res = await this.dbContext.query(query, values);
    if (!res.rows.length) {
      throw new HttpException("Error updating", HttpStatus.BAD_REQUEST);
    }
    // this.updateLastConnected();
    return res.rows[0];
  }

  async updateLastConnected(authId?: number) {
    // console.log("UPDATEING LAST CONNECTED");
    if (!authId) {
      await this.dbContext.query(
        `
        UPDATE users SET last_connect = $1 
        WHERE auth_user_id = get_current_auth_user_id()`,
        [new Date()],
      );
    } else {
      // Have to do this bullshit because the login request wont have the authId and thus RLS fails
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(`SET LOCAL rls.authId = '${authId}'`);
        await client.query(
          `
          UPDATE users SET last_connect = $1 
          WHERE auth_user_id = $2
          `,
          [new Date(), authId],
        );
        await client.query("COMMIT;");
      } catch (e) {
        await client.query("ROLLBACK;");
        throw e;
      } finally {
        client.release();
      }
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

  async findWithFilters(filters: UserQueryDto) {
    const {
      minAge,
      maxAge,
      minFame,
      maxFame,
      distance,
      interests,
      page,
      relationByMe,
      relationToMe,
      genderPref,
      genderIdent,
      order,
      sortBy,
      limit,
    } = filters;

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
      values.push(`(${p.x}, ${p.y})`);
      values.push(distance * 0.62137119); // km -> miles
      whereClauses.push(
        `$${values.length - 1} <@> location <= $${values.length}`,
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
      whereClauses.push(`f.fame_rating >= $${values.length}`);
    }
    if (maxFame !== undefined) {
      values.push(maxFame);
      whereClauses.push(`f.fame_rating <= $${values.length}`);
    }

    if (relationByMe !== undefined) {
      const clause = `EXISTS (
        SELECT 1 FROM relations rBy
        WHERE rBy.liker_id = get_current_auth_user_id() AND rBy.liked_id = u.auth_user_id $AND )
      `;
      if (relationByMe === "viewed") {
        whereClauses.push(
          clause.replace(
            "$AND",
            "AND rBy.status IN ('viewed', 'liked', 'unliked')",
          ),
        );
      } else if (relationByMe === "undecided") {
        whereClauses.push(
          `NOT EXISTS (SELECT 1 FROM relations rBy WHERE 
          rBy.liker_id = get_current_auth_user_id() AND rBy.liked_id = u.auth_user_id
          AND rBy.status IN ('liked', 'unliked'))
          `,
        );
      } else if (["liked", "unliked"].includes(relationByMe)) {
        values.push(relationByMe);
        whereClauses.push(
          clause.replace("$AND", `AND rBy.status = $${values.length}`),
        );
      } else if (relationByMe === "unseen") {
        whereClauses.push(
          `NOT EXISTS (SELECT 1 FROM relations rBy WHERE 
          rBy.liker_id = get_current_auth_user_id() AND rBy.liked_id = u.auth_user_id)`,
        );
      }
    }

    if (relationToMe !== undefined) {
      const clause = `EXISTS (
      SELECT 1 FROM relations rTo
      WHERE rTo.liked_id = get_current_auth_user_id() AND rTo.liker_id = u.auth_user_id $AND )
      `;
      if (relationToMe === "viewed") {
        whereClauses.push(
          clause.replace(
            "$AND",
            "AND rTo.status IN ('viewed', 'liked', 'unliked')",
          ),
        );
      } else if (relationToMe === "undecided") {
        whereClauses.push(
          `NOT EXISTS (SELECT 1 FROM relations rTo WHERE 
          rTo.liked_id = get_current_auth_user_id() AND rTo.liker_id = u.auth_user_id
          AND rTo.status IN ('liked', 'unliked'))`,
        );
      } else if (["liked", "unliked"].includes(relationToMe)) {
        values.push(relationToMe);
        whereClauses.push(
          clause.replace("$AND", `AND rTo.status = $${values.length}`),
        );
      } else if (relationToMe === "unseen") {
        whereClauses.push(
          `NOT EXISTS (SELECT 1 FROM relations rTo WHERE 
          rTo.liked_id = get_current_auth_user_id() AND rTo.liker_id = u.auth_user_id)`,
        );
      }
    }

    if (genderPref !== undefined) {
      if (genderPref !== "other") {
        values.push(genderPref);
        whereClauses.push(`u.preference = $${values.length}`);
      }
    }

    if (genderIdent !== undefined) {
      if (genderPref !== "other") {
        values.push(genderIdent);
        whereClauses.push(`u.gender = $${values.length}`);
      }
    }

    type Order = "ASC" | "DESC";
    const invertOrder = (): Order => (orderKeyword === "ASC" ? "DESC" : "ASC");
    var orderKeyword: Order = order === "asc" ? "ASC" : "DESC";
    var secondOrderKeyword: Order = invertOrder();

    const { orderClause, selectClause, orderJoinClause } = (() => {
      switch (sortBy) {
        case "numTagsMatched":
          return {
            orderClause: "i.interest_score",
            selectClause: ", i.interest_score",
            orderJoinClause:
              "JOIN get_users_interest_score_to(get_current_auth_user_id()) i ON i.auth_user_id = u.auth_user_id",
          };

        case "matchScore":
          return {
            orderClause: "m.match_score",
            selectClause: ", m.match_score",
            orderJoinClause:
              "JOIN get_users_match_score_to(get_current_auth_user_id()) m ON m.auth_user_id = u.auth_user_id",
          };

        case "distance":
          orderKeyword = order === undefined ? "ASC" : orderKeyword;
          secondOrderKeyword = orderKeyword;

          return {
            orderClause: "d.distance_km",
            selectClause: ", d.distance_km",
            orderJoinClause:
              "JOIN get_users_distance_to(get_current_auth_user_id()) d ON d.auth_user_id = u.auth_user_id",
          };

        case "age":
          orderKeyword = order === undefined ? "ASC" : orderKeyword;
          secondOrderKeyword = orderKeyword;
          return {
            orderClause: "u.birthday",
            selectClause: "",
            orderJoinClause: "",
          };

        case undefined:
        // fall through intentionally

        case "fame":
          return {
            orderClause: "f.fame_rating",
            selectClause: "",
            orderJoinClause: "",
          };
      }
    })();

    values.push(page * limit); // LIMIT
    values.push(page * limit - limit); // OFFSET

    const where = whereClauses.length
      ? `AND ${whereClauses.join(" AND ")}`
      : "";
    const query = `
    SELECT u.*, f.fame_rating ${selectClause} FROM users u
    JOIN fame_view f ON u.auth_user_id = f.auth_user_id
    ${orderJoinClause}
    WHERE u.auth_user_id != get_current_auth_user_id() ${where}
    ORDER BY ${orderClause} ${orderKeyword}, u.first_name ${secondOrderKeyword}
    LIMIT $${values.length - 1} OFFSET $${values.length}
    `;

    const result = await this.dbContext.query(query, values);
    return result.rows;
  }
}
