import { Injectable, UnauthorizedException } from '@nestjs/common';
import { User } from 'src/users/entities/user.entity';
import { AuthService } from '../auth.service';
import { RefreshTokenService } from 'src/tokens/refreshToken.service';
import { cookieConfig } from 'src/config/cookie.config';
import { Response } from 'express';

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly authService: AuthService,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async login(user: Pick<User, 'id' | 'email' | 'isActive'>, res: Response) {
    if (!user.isActive) {
      throw new UnauthorizedException();
    }

    const accessToken = this.authService.generateAccessToken(user);

    const newRefreshToken = await this.refreshTokenService.create(user);

    res.cookie('refreshToken', newRefreshToken, cookieConfig);

    return { accessToken };
  }

  async refreshToken(user: Pick<User, 'id'>, res: Response) {
    const accessToken = this.authService.generateAccessToken(user);

    const newRefreshToken = await this.refreshTokenService.create(user);

    res.cookie('refreshToken', newRefreshToken, cookieConfig);

    return {
      accessToken,
    };
  }
}
