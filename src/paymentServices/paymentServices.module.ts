import { forwardRef, Module } from '@nestjs/common';
import { PaymentServicesController } from './paymentServices.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { VisaServiceModule } from 'src/visaServices/visaService.module';
import { PaymentService } from './entities/paymentService.entity';
import { PaymentServices } from './paymentServices.service';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { PaymentServiceHelper } from './helper/paymentService.helper';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { StripeCustomerModule } from 'src/stripeCustomer/stripeCustomer.module';
import { SystemModule } from 'src/system/system.module';
import { System } from 'src/system/entities/system.entity';
import { UserModule } from 'src/users/user.module';
import { PaymentServiceAdminController } from './admin/paymentServiceAdmin.controller';
import { PaymentServiceAdminService } from './admin/paymentServiceAdmin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentService, VisaApplication, System]),
    ConsultationRequestsModule,
    VisaServiceModule,
    NotificationsModule,
    StripeCustomerModule,
    UserModule,
    forwardRef(() => SystemModule),
  ],
  controllers: [PaymentServicesController, PaymentServiceAdminController],
  providers: [
    PaymentServices,
    PaymentServiceHelper,
    PaymentServiceAdminService,
  ],
  exports: [PaymentServices],
})
export class PaymentServicesModule {}
