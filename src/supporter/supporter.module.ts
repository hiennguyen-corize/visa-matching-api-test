import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Supporter } from './entities/supporter.entity';
import { ConsultationSupporter } from './entities/consultationSupporter.entity';
import { SupporterService } from './supporter.service';
import { SupporterController } from './supporter.controller';
import { User } from 'src/users/entities/user.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { SystemModule } from 'src/system/system.module';
import { SupporterHelper } from './helper/supporter.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Supporter,
      ConsultationSupporter,
      User,
      Agency,
      ConsultationRequest,
    ]),
    SystemModule,
  ],
  controllers: [SupporterController],
  providers: [SupporterService, SupporterHelper],
  exports: [],
})
export class SupporterModule {}
