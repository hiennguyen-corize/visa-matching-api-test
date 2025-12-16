import { forwardRef, Module } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { TwilioController } from './twilio.controller';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from 'src/users/user.module';
import { AgencyModule } from 'src/agency/agency.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TwilioRoom } from './entities/twilioRoom.entity';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([TwilioRoom]),
    forwardRef(() => UserModule),
    forwardRef(() => AgencyModule),
    forwardRef(() => ConsultationRequestsModule),
  ],
  controllers: [TwilioController],
  providers: [TwilioService],
  exports: [TwilioService],
})
export class TwilioModule {}
