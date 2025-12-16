import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agency } from 'src/agency/entities/agency.entity';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { ReportHelper } from './helper/report.helper';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Agency,
      PaymentService,
      VisaApplication,
      ConsultationRequest,
    ]),
  ],
  controllers: [ReportController],
  providers: [ReportService, ReportHelper],
  exports: [ReportService],
})
export class ReportModule {}
