import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StripeCustomer } from './entities/stripeCustomer.entity';
import { StripeCustomerController } from './stripeCustomer.controller';
import { StripeCustomerService } from './stripeCustomer.service';
import { Agency } from 'src/agency/entities/agency.entity';
import { AdminStripeService } from './admin/adminStripe.service';
import { AdminStripeController } from './admin/adminStripe.controller';
import { UserModule } from 'src/users/user.module';
import { System } from 'src/system/entities/system.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([StripeCustomer, Agency, System]),
    UserModule,
  ],
  controllers: [StripeCustomerController, AdminStripeController],
  providers: [StripeCustomerService, AdminStripeService],
  exports: [StripeCustomerService],
})
export class StripeCustomerModule {}
