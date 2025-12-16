import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from 'src/users/user.service';
import { UserRole } from 'src/users/types/user.type';
type Payload = {
  id: number;
  role: UserRole;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private userService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.TOKEN_SECRET,
    });
  }

  async validate(payload: Payload) {
    const user = await this.userService.findById(payload.id);

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    return {
      id: payload.id,
      role: user.role,
      email: user.email,
      userName: user.userName,
    };
  }
}
