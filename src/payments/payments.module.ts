import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StripeCustomer } from 'src/stripeCustomer/entities/stripeCustomer.entity';
import { PaymentController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { PaymentServicesModule } from 'src/paymentServices/paymentServices.module';
import { PaymentValidateHelper } from './helper/PaymentValidate.helper';
import { StripeCustomerModule } from 'src/stripeCustomer/stripeCustomer.module';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { SystemModule } from 'src/system/system.module';
import { CheckPaymentServiceHelper } from './helper/CheckPaymentService.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StripeCustomer,
      ConsultationRequest,
      PaymentService,
    ]),
    ConsultationRequestsModule,
    PaymentServicesModule,
    StripeCustomerModule,
    SystemModule,
  ],
  controllers: [PaymentController],
  providers: [
    PaymentsService,
    PaymentValidateHelper,
    CheckPaymentServiceHelper,
  ],
  exports: [PaymentsService],
})
export class PaymentModule {}
