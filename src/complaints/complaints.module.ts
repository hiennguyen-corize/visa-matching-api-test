import { Module } from '@nestjs/common';
import { ComplaintsService } from './complaints.service';
import { ComplaintsController } from './complaints.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Complaint } from './entities/complaint.entity';
import { ConsultationRequestsModule } from 'src/consultationRequests/consultationRequests.module';
import { UserModule } from 'src/users/user.module';
import { MailModule } from 'src/mails/mail.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { ComplaintHelper } from './helper/complaint.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([Complaint]),
    ConsultationRequestsModule,
    UserModule,
    NotificationsModule,
    MailModule,
  ],
  controllers: [ComplaintsController],
  providers: [ComplaintsService, ComplaintHelper],
})
export class ComplaintsModule {}
