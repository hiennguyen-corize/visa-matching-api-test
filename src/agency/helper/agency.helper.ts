import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';

import { GetReportOverviewHelperDto } from '../dto/getReportOverviewHelper.dto';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { Repository } from 'typeorm';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { VisaApplicationStatus } from 'src/visaApplications/types/visaApplication.type';
import { User } from 'src/users/entities/user.entity';

import { getEndDate, getStartAndEndDate } from 'src/utils/getDate';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';

@Injectable()
export class AgencyHelper {
  async totalConsultationRequest(
    dataSource: Repository<ConsultationRequest>,
    option: GetReportOverviewHelperDto,
  ): Promise<{
    totalConsultationRequest: number;
    totalConsultationRequestCanceled: number;
    consultationRequestIds: number[];
  }> {
    const { month, year, agencyId } = option;
    const { startDate, endDate } = getStartAndEndDate(month, year);

    const queryBuilder = dataSource
      .createQueryBuilder('consultationRequest')
      .where('consultationRequest.agency_id = :id', { id: agencyId });

    if (startDate && endDate) {
      const endDateObj = new Date(getEndDate(endDate));

      queryBuilder.andWhere(
        'consultationRequest.created_at BETWEEN :startDate AND :endDate',
        {
          startDate,
          endDate: endDateObj,
        },
      );
    }

    const consultationRequest = await queryBuilder.getMany();

    const totalConsultationRequest = consultationRequest.length;
    const totalConsultationRequestCanceled = consultationRequest.filter(
      (item) => item.status === ConsultationRequestStatus.CANCELLED,
    ).length;
    const consultationRequestIds = consultationRequest.map((item) => item.id);

    const result = {
      totalConsultationRequest,
      totalConsultationRequestCanceled,
      consultationRequestIds,
    };

    return result;
  }

  async totalVisaApplication(
    dataSource: Repository<VisaApplication>,
    option: GetReportOverviewHelperDto,
    consultationRequestIds: number[],
  ): Promise<{
    totalVisaApplication: number;
    totalVisaApplicationApproved: number;
    totalVisaApplicationFailed: number;
  }> {
    if (consultationRequestIds.length === 0) {
      return {
        totalVisaApplication: 0,
        totalVisaApplicationApproved: 0,
        totalVisaApplicationFailed: 0,
      };
    }

    const { month, year } = option;
    const { startDate, endDate } = getStartAndEndDate(month, year);

    const visaApplicationQueryBuilder = dataSource
      .createQueryBuilder('visaApplication')
      .where(
        'visaApplication.consultation_request_id IN (:...consultationRequestId)',
        {
          consultationRequestId: consultationRequestIds,
        },
      );
    if (startDate && endDate) {
      const endDateObj = new Date(getEndDate(endDate));

      visaApplicationQueryBuilder.andWhere(
        'visaApplication.created_at BETWEEN :startDate AND :endDate',
        {
          startDate,
          endDate: endDateObj,
        },
      );
    }

    const visaApplication = await visaApplicationQueryBuilder.getMany();

    const totalVisaApplication = visaApplication.length;
    const totalVisaApplicationApproved = visaApplication.filter(
      (item) => item.status === VisaApplicationStatus.ISSUED,
    ).length;

    const totalVisaApplicationFailed = visaApplication.filter(
      (item) => item.status === VisaApplicationStatus.REFUSED,
    ).length;

    const result = {
      totalVisaApplication,
      totalVisaApplicationApproved,
      totalVisaApplicationFailed,
    };

    return result;
  }

  async totalRevenue(
    dataSource: Repository<PaymentService>,
    option: GetReportOverviewHelperDto,
    user: User,
  ): Promise<{
    totalRevenue: number;
    totalRevenueHold: number;
    totalRevenuePending: number;
  }> {
    const { month, year } = option;
    const { startDate, endDate } = getStartAndEndDate(month, year);

    const endDateObj = new Date(getEndDate(endDate));

    const qb = dataSource
      .createQueryBuilder('paymentService')
      .leftJoin(
        'consultation_request',
        'cr',
        'paymentService.consultation_request_id = cr.id',
      )
      .leftJoin('agency', 'agency', 'cr.agency_id = agency.id')
      .where('agency.id = :agencyId', { agencyId: user.agency.id })
      .andWhere('paymentService.status IN (:...statuses)', {
        statuses: [
          PaymentServiceStatus.COMPLETED,
          PaymentServiceStatus.PENDING,
          PaymentServiceStatus.HOLD,
        ],
      });

    if (startDate && endDate) {
      qb.andWhere('paymentService.created_at BETWEEN :start AND :end', {
        start: startDate,
        end: endDateObj,
      });
    }

    const results = await qb
      .select('paymentService.id')
      .addSelect(
        "paymentService.price_breakdown ->> 'agencyRevenue'",
        'agencyRevenue',
      )
      .addSelect('paymentService.status', 'status')
      .getRawMany();

    let totalRevenue = new Decimal(0);
    let totalRevenueHold = new Decimal(0);
    let totalRevenuePending = new Decimal(0);

    results.forEach((item) => {
      const amount = new Decimal(item.agencyRevenue ?? 0);

      switch (item.status) {
        case PaymentServiceStatus.COMPLETED:
          totalRevenue = totalRevenue.plus(amount);
          break;

        case PaymentServiceStatus.HOLD:
          totalRevenueHold = totalRevenueHold.plus(amount);
          break;

        case PaymentServiceStatus.PENDING:
          totalRevenuePending = totalRevenuePending.plus(amount);
          break;
      }
    });

    return {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalRevenueHold: Number(totalRevenueHold.toFixed(2)),
      totalRevenuePending: Number(totalRevenuePending.toFixed(2)),
    };
  }
}
