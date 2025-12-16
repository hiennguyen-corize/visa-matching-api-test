import { BadRequestException } from '@nestjs/common';
import { supporterErrorMessages } from '../supporter.error';
import { PHONE_NUMBER_REGEX } from 'src/common/regex/regex';
import { User } from 'src/users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

export class SupporterHelper {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async validateSupporter(
    email: string,
    phoneNumber?: string,
  ): Promise<boolean> {
    const userByEmail = await this.userRepository.findOne({
      where: { email },
    });

    if (userByEmail) {
      throw new BadRequestException(
        supporterErrorMessages.EMAIL_ALREADY_EXISTS,
      );
    }

    if (phoneNumber) {
      const isValidPhoneNumber = PHONE_NUMBER_REGEX.test(phoneNumber);

      if (!isValidPhoneNumber) {
        throw new BadRequestException(
          supporterErrorMessages.INVALID_PHONE_NUMBER,
        );
      }
      const userByPhoneNumber = await this.userRepository.findOne({
        where: { phoneNumber },
      });

      if (userByPhoneNumber) {
        throw new BadRequestException(
          supporterErrorMessages.PHONE_NUMBER_ALREADY_EXISTS,
        );
      }
    }

    return true;
  }
}
