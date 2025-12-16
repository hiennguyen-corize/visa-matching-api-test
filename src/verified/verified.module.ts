import { Module } from '@nestjs/common';
import { VerifiedService } from './verified.service';
import { UserModule } from 'src/users/user.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Verified } from './entities/verified.entity';
import { MailModule } from 'src/mails/mail.module';

@Module({
  imports: [MailModule, UserModule, TypeOrmModule.forFeature([Verified])],
  controllers: [],
  providers: [VerifiedService],
  exports: [VerifiedService],
})
export class VerifiedModule {}
