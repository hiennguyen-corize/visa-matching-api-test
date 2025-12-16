import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

interface JwtUser {
  id: string;
  role: string;
}

@Injectable()
/**
 * Guard that optionally authenticates requests with JWT.
 * If no token or invalid token, request proceeds as unauthenticated.
 */
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser extends JwtUser | undefined = JwtUser | undefined>(
    err: unknown,
    user: TUser,
    info: unknown,
  ): TUser {
    if (err || info || !user) {
      return undefined as TUser;
    }
    return user;
  }
}
