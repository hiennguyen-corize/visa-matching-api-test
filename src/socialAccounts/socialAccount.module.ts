import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialAccount } from './entities/socialAccount.entity';
import { SocialAccountService } from './socialAccount.service';

@Module({
  imports: [TypeOrmModule.forFeature([SocialAccount])],
  controllers: [],
  providers: [SocialAccountService],
  exports: [SocialAccountService],
})
export class SocialAccountModule {}
