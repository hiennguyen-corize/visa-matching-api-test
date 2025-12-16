import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { RefreshToken } from './entities/refreshToken.entity';
import {
  DeleteResult,
  FindManyOptions,
  FindOneOptions,
  Repository,
} from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/users/entities/user.entity';
import appConfig from 'src/config/app.config';
import { NullableType } from 'src/utils/nullable.type';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
  ) {}

  async findOne(
    conditions: FindOneOptions<RefreshToken>,
  ): Promise<NullableType<RefreshToken>> {
    return this.refreshTokenRepository.findOne(conditions);
  }

  async findMany(
    conditions: FindManyOptions<RefreshToken>,
  ): Promise<RefreshToken[]> {
    return this.refreshTokenRepository.find(conditions);
  }

  async create(user: Pick<User, 'id'>): Promise<string> {
    const refreshToken = this.generateToken(user);

    const salt = await bcrypt.genSalt();
    const hashedTokenRefreshToken = await bcrypt.hash(refreshToken, salt);

    await this.refreshTokenRepository.delete({ user: { id: user.id } });

    await this.refreshTokenRepository.save({
      user: { id: user.id },
      token: hashedTokenRefreshToken,
      expiresAt: new Date(this.jwtService.decode(refreshToken)['exp'] * 1000),
    });

    return refreshToken;
  }

  private generateToken(user: Pick<User, 'id'>): string {
    const payload = { id: user.id };

    return this.jwtService.sign(payload, {
      expiresIn: appConfig.refreshTokenLifeTime,
      secret: process.env.REFRESH_TOKEN_SECRET,
    });
  }

  async delete(user: Pick<User, 'id'>): Promise<DeleteResult> {
    return this.refreshTokenRepository.delete({
      user: { id: user.id },
    });
  }
}
