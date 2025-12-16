import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VisaAttachmentFile } from './entities/visaAttachmentFile.entity';
import { VisaAttachmentFileService } from './visaAttachmentFile.service';
import { StorageModule } from 'src/storages/storage.module';
import { VisaApplicationsModule } from 'src/visaApplications/visaApplications.module';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { VisaServiceModule } from 'src/visaServices/visaService.module';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { UserModule } from 'src/users/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([VisaAttachmentFile, VisaApplication]),
    StorageModule,
    VisaServiceModule,
    ConsultationRequestsModule,
    UserModule,
    forwardRef(() => VisaApplicationsModule),
  ],
  controllers: [],
  providers: [VisaAttachmentFileService],
  exports: [VisaAttachmentFileService],
})
export class VisaAttachmentFileModule {}
