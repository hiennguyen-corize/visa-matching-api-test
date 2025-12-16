import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './config/db.config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AuthModule } from './auth/auth.module';
import { AgencyModule } from './agency/agency.module';
import { VisaServiceModule } from './visaServices/visaService.module';
import { GeoLocationModule } from './geoLocations/geoLocation.module';
import { VisaTypesModule } from './visaTypes/visaTypes.module';
import { ConsultationRequestsModule } from './consultationRequests/consultationRequests.module';
import { StorageModule } from './storages/storage.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UserModule } from './users/user.module';
import { TwilioModule } from './twilio/twilio.module';
import { VisaApplicationsModule } from './visaApplications/visaApplications.module';
import { ThrottlerModule } from '@nestjs/throttler';
import appConfig from './config/app.config';
import { VisaAttachmentFileModule } from './visaAttachmentFile/visaAttachmentFile.module';
import { CustomThrottlerGuard } from './auth/guards/throttler.guard';
import { PaymentServicesModule } from './paymentServices/paymentServices.module';
import { VisaApplicationProgressModule } from './visaApplicationProgress/visaApplicationProgress.module';
import { PaymentModule } from './payments/payments.module';
import { FavoriteAgenciesModule } from './favoriteAgencies/favoriteAgencies.module';
import { RatingsModule } from './ratings/ratings.module';
import { SystemModule } from './system/system.module';
import { TestingModule } from './testing/testing.module';
import { ReportModule } from './report/report.module';
import { ComplaintsModule } from './complaints/complaints.module';
import { TaskScheduleModule } from './task-schedule/taskSchedule.module';
import { ScheduleModule } from '@nestjs/schedule';
import { SupporterModule } from './supporter/supporter.module';
import { SupporterPaymentModule } from './supporterPayment/supporterPayment.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRoot({
      ...dataSourceOptions,
      autoLoadEntities: true,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    AuthModule,
    AgencyModule,
    VisaServiceModule,
    GeoLocationModule,
    VisaTypesModule,
    ConsultationRequestsModule,
    StorageModule,
    NotificationsModule,
    UserModule,
    TwilioModule,
    VisaApplicationsModule,
    FavoriteAgenciesModule,
    RatingsModule,
    ...(process.env.ENABLE_TESTING_API === 'true' ? [TestingModule] : []),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: appConfig.ttl,
          limit: appConfig.rateLimit,
        },
      ],
    }),
    VisaAttachmentFileModule,
    PaymentServicesModule,
    PaymentModule,
    VisaApplicationProgressModule,
    SystemModule,
    ReportModule,
    ComplaintsModule,
    TaskScheduleModule,
    SupporterModule,
    SupporterPaymentModule,
  ],
  controllers: [AppController],
  providers: [AppService, CustomThrottlerGuard],
})
export class AppModule {}
