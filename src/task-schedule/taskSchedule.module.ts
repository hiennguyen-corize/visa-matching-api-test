import { Module } from '@nestjs/common';
import { TaskScheduleService } from './taskSchedule.service';
import { PaymentServicesModule } from '../paymentServices/paymentServices.module';
import { PaymentModule } from 'src/payments/payments.module';

@Module({
  imports: [PaymentServicesModule, PaymentModule],
  controllers: [],
  providers: [TaskScheduleService],
})
export class TaskScheduleModule {}
