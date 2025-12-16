import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOneOptions, Repository } from 'typeorm';
import { Verified } from './entities/verified.entity';
import * as dayjs from 'dayjs';
import { UsersService } from 'src/users/user.service';
import { verifiedErrorMessages } from './verified.error';
import { NullableType } from 'src/utils/nullable.type';
import { User } from 'src/users/entities/user.entity';
import { successMessage } from 'src/utils/common';

@Injectable()
export class VerifiedService {
  constructor(
    @InjectRepository(Verified)
    private readonly verifiedRepo: Repository<Verified>,
    private readonly userService: UsersService,
  ) {}

  async findOne(
    conditions: FindOneOptions<Verified>,
  ): Promise<NullableType<Verified>> {
    return this.verifiedRepo.findOne(conditions);
  }

  async delete(id: number): Promise<void> {
    await this.verifiedRepo.delete({ id });
  }

  async create(email: User['email']): Promise<string> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new BadRequestException(verifiedErrorMessages.EMAIL_NOT_FOUND);
    }

    const existingCode = await this.findOne({
      where: { user: { id: user.id }, isUsed: false },
      order: { createdAt: 'DESC' },
    });

    if (existingCode) {
      const currentExpiresAt = new Date(existingCode.expiresAt);
      if (currentExpiresAt > new Date()) {
        throw new HttpException(
          {
            message: verifiedErrorMessages.TOO_MANY_REQUESTS,
            error: 'Too many requests',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      await this.verifiedRepo.delete({ id: existingCode.id });
    }

    const code = this.generateCode();

    const expiresAt = this.getExpiresAt();

    const otp = this.verifiedRepo.create({
      user: { id: user.id },
      code,
      expiresAt,
    });

    await this.verifiedRepo.save(otp);

    return code;
  }

  async verifyCode(code: string): Promise<Verified> {
    const verifiedRecord = await this.findOne({
      where: { code, isUsed: false },
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });

    const now = new Date();
    const expiresAt = new Date(verifiedRecord?.expiresAt);

    if (!verifiedRecord) {
      throw new BadRequestException(verifiedErrorMessages.INVALID_CODE);
    }

    if (expiresAt < now) {
      throw new BadRequestException(verifiedErrorMessages.THE_CODE_HAS_EXPIRED);
    }

    return verifiedRecord;
  }

  private generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private getExpiresAt(): Date {
    return dayjs().add(1, 'minute').toDate();
  }

  async update(verifiedCode: Verified): Promise<{ message: string }> {
    await this.verifiedRepo.save(verifiedCode);

    return successMessage;
  }
}
