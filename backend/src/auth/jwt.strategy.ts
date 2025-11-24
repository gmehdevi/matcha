import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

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

    return { authUserId: payload.sub, email: payload.email };
  }
}
