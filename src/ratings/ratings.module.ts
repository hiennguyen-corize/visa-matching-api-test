import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RatingsService } from './ratings.service';
import { Rating } from './entities/rating.entity';
import { RatingsController } from './ratings.controller';
import { RatingHelper } from './helper/rating.helper';
import { AgencyModule } from 'src/agency/agency.module';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { AdminRatingsController } from './admin/adminRating.controller';
import { AdminRatingsService } from './admin/adminRating.service';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { UserModule } from 'src/users/user.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { User } from 'src/users/entities/user.entity';
import { SystemModule } from 'src/system/system.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Rating, ConsultationRequest, User]),
    forwardRef(() => AgencyModule),
    ConsultationRequestsModule,
    NotificationsModule,
    forwardRef(() => UserModule),
    SystemModule,
  ],
  controllers: [RatingsController, AdminRatingsController],
  providers: [RatingsService, RatingHelper, AdminRatingsService],
  exports: [RatingsService],
})
export class RatingsModule {}
