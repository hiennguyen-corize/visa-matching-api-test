import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VisaServiceModule } from 'src/visaServices/visaService.module';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { VisaApplication } from './entities/visaApplication.entity';
import { VisaApplicationsController } from './visaApplications.controller';
import { VisaApplicationsService } from './visaApplications.service';
import { StorageModule } from 'src/storages/storage.module';
import { VisaAttachmentFileModule } from 'src/visaAttachmentFile/visaAttachmentFile.module';
import { UserModule } from 'src/users/user.module';
import { VisaApplicationHelper } from './helper/visaApplication.helper';
import { VisaAttachmentFile } from 'src/visaAttachmentFile/entities/visaAttachmentFile.entity';
import { VisaApplicationProgress } from 'src/visaApplicationProgress/entities/visaApplicationProgress.entity';
import { AgencyModule } from 'src/agency/agency.module';
import { PaymentServicesModule } from 'src/paymentServices/paymentServices.module';
import { VisaApplicationAdminController } from './admin/visaApplicationsAdmin.controller';
import { VisaApplicationAdminService } from './admin/visaApplicationsAdmin.service';
import { PaymentModule } from 'src/payments/payments.module';
import { SystemModule } from 'src/system/system.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VisaApplication,
      VisaAttachmentFile,
      VisaApplicationProgress,
    ]),
    VisaServiceModule,
    ConsultationRequestsModule,
    StorageModule,
    VisaAttachmentFileModule,
    UserModule,
    AgencyModule,
    PaymentServicesModule,
    PaymentModule,
    SystemModule,
  ],
  controllers: [VisaApplicationsController, VisaApplicationAdminController],
  providers: [
    VisaApplicationsService,
    VisaApplicationHelper,
    VisaApplicationAdminService,
  ],
  exports: [VisaApplicationsService],
})
export class VisaApplicationsModule {}
