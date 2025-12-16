import { forwardRef, Module } from '@nestjs/common';
import { AgencyService } from './agency.service';
import { AgencyController } from './agency.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agency } from './entities/agency.entity';
import { UserModule } from 'src/users/user.module';
import { RatingsModule } from 'src/ratings/ratings.module';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { AgencyHelper } from './helper/agency.helper';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { Rating } from 'src/ratings/entities/rating.entity';
import { AdminAgencyController } from './admin/adminAgency.controller';
import { AdminAgencyService } from './admin/adminAgency.service';
import { User } from 'src/users/entities/user.entity';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Supporter } from 'src/supporter/entities/supporter.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Agency,
      Service,
      VisaApplication,
      ConsultationRequest,
      Rating,
      User,
      PaymentService,
      Supporter,
    ]),
    forwardRef(() => UserModule),
    forwardRef(() => RatingsModule),
    forwardRef(() => ConsultationRequestsModule),
    NotificationsModule,
  ],
  controllers: [AgencyController, AdminAgencyController],
  providers: [AgencyService, AgencyHelper, AdminAgencyService],
  exports: [AgencyService],
})
export class AgencyModule {}
