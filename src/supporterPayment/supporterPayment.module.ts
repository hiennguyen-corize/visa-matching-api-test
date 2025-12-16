import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SupporterPayment } from './entities/supporterPayment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SupporterPayment])],
  providers: [],
  exports: [],
})
export class SupporterPaymentModule {}
