import { BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { In, Repository } from 'typeorm';
import { paymentsErrorMessages } from '../payments.error';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';

import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';

export class PaymentValidateHelper {
  constructor(
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepo: Repository<PaymentService>,

    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepo: Repository<ConsultationRequest>,
  ) {}

  async validateExistingServices(consultationId: number, serviceIds: number[]) {
    const existingServices = await this.checkServicesInConsultation(
      consultationId,
      serviceIds,
    );

    if (!existingServices) {
      throw new BadRequestException(paymentsErrorMessages.SERVICE_NOT_FOUND);
    }
  }

  async checkServicesInConsultation(
    consultationId: number,
    serviceIds: number[],
  ): Promise<boolean> {
    const findService = await this.paymentServiceRepo.find({
      where: {
        consultationRequest: { id: consultationId },
        service: { id: In(serviceIds) },
      },
    });

    return !!findService.length;
  }

  async validateServicePaid(consultationId: number, serviceIds: number[]) {
    const findServicePaid = await this.paymentServiceRepo.find({
      where: {
        consultationRequest: { id: consultationId },
        status: PaymentServiceStatus.COMPLETED,
        service: { id: In(serviceIds) },
      },
    });

    const hasServicePaid = findServicePaid.length > 0;
    if (hasServicePaid) {
      throw new BadRequestException(paymentsErrorMessages.HAS_SERVICE_PAID);
    }
  }

  async checkStripeAccountExists(consultationId: number): Promise<string> {
    const agency = (
      await this.consultationRequestRepo.findOne({
        where: { id: consultationId },
        relations: ['agency'],
      })
    ).agency;

    if (!agency.bankAccountInfo) {
      throw new BadRequestException(
        paymentsErrorMessages.AGENCY_BANK_ACCOUNT_NOT_FOUND,
      );
    }
    return agency.bankAccountInfo;
  }
}
