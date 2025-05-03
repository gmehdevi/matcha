import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    // TODO add an update to the user last_connected
    // TODO : validation should happen here, or maybe not? https://docs.nestjs.com/recipes/passport#implementing-passport-local
    console.log("VALIDATE CALLED", payload.sub, payload.email);
    if (!payload.sub)
      throw new HttpException("Invalid JWT token", HttpStatus.FORBIDDEN);
    return { authUserId: payload.sub, email: payload.email };
  }
}
 