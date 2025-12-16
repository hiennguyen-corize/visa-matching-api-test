import { InjectRepository } from '@nestjs/typeorm';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Repository } from 'typeorm';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';

import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { AUTO_TRANSFER_DAYS_NAME } from 'src/config/payment.config';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';
import { VisaApplicationStatus } from 'src/visaApplications/types/visaApplication.type';

const msPerDay = 24 * 60 * 60 * 1000;
const DEFAULT_TRANSFER_DAYS = 40;
export const LIMIT_TRANSFERS = 100;

export class CheckPaymentServiceHelper {
  constructor(
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepo: Repository<PaymentService>,

    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepo: Repository<ConsultationRequest>,

    private readonly systemAdminService: SystemAdminService,
  ) {}

  async getAutoTransferDays() {
    const systemConfig = await this.systemAdminService.getSystem();
    const autoTransferDaysConfig = systemConfig?.find(
      (s) => s.key === AUTO_TRANSFER_DAYS_NAME,
    );

    const autoTransferDays = Number(autoTransferDaysConfig?.value);

    if (isNaN(autoTransferDays)) {
      return DEFAULT_TRANSFER_DAYS;
    }

    return autoTransferDays;
  }

  async getListCompletedConsultation() {
    const holdPaymentServices = await this.consultationRequestRepo.find({
      where: {
        status: ConsultationRequestStatus.COMPLETED,
        visaApplication: { status: VisaApplicationStatus.ISSUED },
      },
      relations: ['agency', 'agency.user', 'user', 'paymentServices'],
    });

    return holdPaymentServices;
  }

  async getHoldPaymentServices(consultationId: number) {
    const holdPaymentServices = await this.paymentServiceRepo.find({
      where: {
        consultationRequest: { id: consultationId },
        status: PaymentServiceStatus.HOLD,
      },
      relations: ['consultationRequest', 'service'],
    });

    return holdPaymentServices;
  }

  calculateDaysSinceUpdate(updatedAt: Date): number {
    const daysSinceUpdate = Math.floor(
      (new Date().getTime() - new Date(updatedAt).getTime()) / msPerDay,
    );

    return daysSinceUpdate;
  }

  isAutoTransferDue(
    daysSinceLastUpdate: number,
    autoTransferDays: number,
  ): boolean {
    return daysSinceLastUpdate >= autoTransferDays;
  }
}
