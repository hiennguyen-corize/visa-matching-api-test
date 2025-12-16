import { Injectable } from '@nestjs/common';

import { FindOneOptions, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { NullableType } from 'src/utils/nullable.type';
import { CreateSocialAccountDto } from './dto/createSocialAccountRequest.dto';
import { SocialAccount } from './entities/socialAccount.entity';

@Injectable()
export class SocialAccountService {
  constructor(
    @InjectRepository(SocialAccount)
    private readonly socialAccountsRepository: Repository<SocialAccount>,
  ) {}

  async findOne(
    condition: FindOneOptions<SocialAccount>,
  ): Promise<NullableType<SocialAccount>> {
    return this.socialAccountsRepository.findOne(condition);
  }

  async create(payload: CreateSocialAccountDto): Promise<SocialAccount> {
    const { userId, providerId, provider } = payload;
    const newSocialAccount = await this.socialAccountsRepository.create({
      user: { id: userId },
      provider,
      providerId,
    });

    return this.socialAccountsRepository.save(newSocialAccount);
  }
}
