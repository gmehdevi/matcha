import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { pool } from "../db/db";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error("JWT_SECRET environment variable is not defined");
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: any) {
    // TODO add an update to the user last_connected
    // TODO : validation should happen here, or maybe not? https://docs.nestjs.com/recipes/passport#implementing-passport-local
    // console.log(newLocal, payload.sub, payload.email);
    if (!payload.sub)
      throw new HttpException("Invalid JWT token", HttpStatus.FORBIDDEN);

    //only allow verification endpoints to pass if not yet verified
    const path = req?.path ?? "";
    const isVerificationRoute =
      path.includes("/auth/verify") ||
      path.includes("/auth/send_verification_email");

    if (!isVerificationRoute) {
      const res = await pool.query(
        "SELECT verified FROM auth_users WHERE id = $1 LIMIT 1",
        [payload.sub],
      );
      if (res.rowCount !== 1 || res.rows[0].verified !== true) {
        throw new HttpException("Email not verified", HttpStatus.FORBIDDEN);
      }
    }

    return { authUserId: payload.sub, email: payload.email };
  }
}
