import { Injectable } from '@nestjs/common';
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
    // TODO : validation should happen here, or maybe not? https://docs.nestjs.com/recipes/passport#implementing-passport-local 
    console.log("VALIDATE CALLED", payload.sub, payload.email);
    return { authUserId: payload.sub, email: payload.email };
  }
}
 