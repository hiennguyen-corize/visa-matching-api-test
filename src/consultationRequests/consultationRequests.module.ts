import { forwardRef, Module } from '@nestjs/common';
import { ConsultationRequestsService } from './consultationRequests.service';
import { ConsultationRequestsController } from './consultationRequests.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsultationRequest } from './entities/consultationRequest.entity';
import { VisaTypesModule } from 'src/visaTypes/visaTypes.module';
import { AgencyModule } from 'src/agency/agency.module';
import { UserModule } from 'src/users/user.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { ConsultationRequestHelper } from './helper/consultationRequest.helper';
import { TwilioModule } from 'src/twilio/twilio.module';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { MailModule } from 'src/mails/mail.module';
import { MailHistoryHelper } from './helper/mailHistory.helper';
import { ConsultationRequestAdminController } from './admin/consultationRequestAdmin.controller';
import { ConsultationRequestsAdminService } from './admin/consultationRequestAdmin.service';
import { SystemModule } from 'src/system/system.module';

@Module({
  imports: [
    VisaTypesModule,
    forwardRef(() => AgencyModule),
    forwardRef(() => UserModule),
    NotificationsModule,
    forwardRef(() => TwilioModule),
    TypeOrmModule.forFeature([ConsultationRequest, PaymentService]),
    forwardRef(() => MailModule),
    SystemModule,
  ],
  controllers: [
    ConsultationRequestsController,
    ConsultationRequestAdminController,
  ],
  providers: [
    ConsultationRequestsService,
    ConsultationRequestHelper,
    MailHistoryHelper,
    ConsultationRequestsAdminService,
  ],
  exports: [ConsultationRequestsService],
})
export class ConsultationRequestsModule {}
