import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Brackets, Repository } from 'typeorm';
import { GetReportStatisticsRequestDto } from '../dto/getReportStatisticsRequest.dto';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { VisaApplicationStatus } from 'src/visaApplications/types/visaApplication.type';
import { Injectable } from '@nestjs/common';
import { getEndDate, getStartAndEndDate } from 'src/utils/getDate';
import Decimal from 'decimal.js';
import { GetReportOverviewHelperDto } from 'src/agency/dto/getReportOverviewHelper.dto';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';

@Injectable()
export class ReportHelper {
  async getSaleOnHoldReport(
    dataSource: Repository<PaymentService>,
    consultationRequestDataSource: Repository<ConsultationRequest>,
    option: GetReportStatisticsRequestDto,
  ): Promise<{
    totalSaleHold: number;
    totalConsultation: number;
  }> {
    const { startDate, endDate, agencyId } = option;

    const endDateReport = new Date(getEndDate(endDate));

    let totalConsultation: number = 0;

    const consultationRequestIds: number[] = [];

    totalConsultation = await consultationRequestDataSource
      .createQueryBuilder('consultationRequest')
      .leftJoinAndSelect('consultationRequest.agency', 'agency')
      .where('consultationRequest.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateReport,
      })
      .getCount();

    if (agencyId) {
      const consultationRequests = await consultationRequestDataSource
        .createQueryBuilder('consultationRequest')
        .leftJoinAndSelect('consultationRequest.agency', 'agency')
        .getMany();
      const consultationRequestByAgency = consultationRequests.filter(
        (item) => item.agency.id === agencyId,
      );

      totalConsultation = consultationRequestByAgency.length;

      consultationRequestIds.push(
        ...consultationRequestByAgency.map((item) => item.id),
      );
    }

    if (agencyId && consultationRequestIds.length === 0) {
      return {
        totalSaleHold: 0,
        totalConsultation,
      };
    }

    const paymentServices = await dataSource
      .createQueryBuilder('paymentService')
      .where('paymentService.status IN (:...status)', {
        status: [PaymentServiceStatus.HOLD, PaymentServiceStatus.COMPLETED],
      })
      .andWhere('paymentService.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateReport,
      })
      .andWhere(
        new Brackets((qb) => {
          if (agencyId) {
            qb.andWhere(
              'paymentService.consultation_request_id IN (:...consultationRequestIds)',
              {
                consultationRequestIds,
              },
            );
          }
        }),
      )
      .addSelect("paymentService.price_breakdown ->> 'systemFee'", 'systemFee')
      .getMany();

    const totalSaleHold = paymentServices.reduce(
      (total, item) => Number(new Decimal(total).plus(item.price)),
      0,
    );

    return {
      totalSaleHold,
      totalConsultation,
    };
  }

  async getVisaApplicationReport(
    dataSource: Repository<VisaApplication>,
    consultationRequestDataSource: Repository<ConsultationRequest>,
    option: GetReportStatisticsRequestDto,
  ): Promise<{
    totalVisaApplication: number;
    totalVisaPending: number;
    totalVisaIssued: number;
  }> {
    const { startDate, endDate, agencyId } = option;

    const endDateReport = new Date(getEndDate(endDate));

    const consultationRequestIds: number[] = [];
    if (agencyId) {
      const consultationRequestByAgency = await consultationRequestDataSource
        .createQueryBuilder('consultationRequest')
        .leftJoinAndSelect('consultationRequest.agency', 'agency')
        .where('agency.id = :id', { id: agencyId })
        .getMany();

      if (consultationRequestByAgency.length === 0) {
        return {
          totalVisaApplication: 0,
          totalVisaPending: 0,
          totalVisaIssued: 0,
        };
      }

      consultationRequestIds.push(
        ...consultationRequestByAgency.map((item) => item.id),
      );
    }

    const visaApplications = await dataSource
      .createQueryBuilder('visaApplication')
      .where('visaApplication.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateReport,
      })
      .andWhere(
        new Brackets((qb) => {
          if (agencyId) {
            qb.andWhere(
              'visaApplication.consultation_request_id IN (:...consultationRequestIds)',
              { consultationRequestIds },
            );
          }
        }),
      )
      .getMany();

    const totalVisaApplication = visaApplications.length;

    const totalVisaPending = visaApplications.filter(
      (item) => item.status === VisaApplicationStatus.PENDING,
    ).length;

    const totalVisaIssued = visaApplications.filter(
      (item) => item.status === VisaApplicationStatus.ISSUED,
    ).length;

    return {
      totalVisaApplication,
      totalVisaPending,
      totalVisaIssued,
    };
  }

  async getTotalConsultationRequest(
    dataSource: Repository<ConsultationRequest>,
    option: GetReportOverviewHelperDto,
  ): Promise<{
    totalConsultationRequest: number;
    totalConsultationRequestCanceled: number;
    consultationRequestIds: number[];
  }> {
    const { month, year, agencyId } = option;
    const { startDate, endDate } = getStartAndEndDate(month, year);
    const consultationRequestIds: number[] = [];

    const endDateObj = new Date(getEndDate(endDate));

    const consultationRequest = await dataSource
      .createQueryBuilder('consultationRequest')
      .where('consultationRequest.created_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateObj,
      })
      .getMany();

    if (agencyId) {
      const consultationRequestQueryBuilder = await dataSource
        .createQueryBuilder('consultationRequest')
        .where('consultationRequest.agency_id = :id', {
          id: agencyId,
        })
        .getMany();

      consultationRequestIds.push(
        ...consultationRequestQueryBuilder.map((item) => item.id),
      );
    }

    const totalConsultationRequest = consultationRequest.length;
    const totalConsultationRequestCanceled = consultationRequest.filter(
      (item) => item.status === ConsultationRequestStatus.CANCELLED,
    ).length;

    const result = {
      totalConsultationRequest,
      totalConsultationRequestCanceled,
      consultationRequestIds,
    };

    return result;
  }

  async getTotalVisaApplication(
    dataSource: Repository<VisaApplication>,
    option: GetReportOverviewHelperDto,
    consultationRequestIds: number[],
  ): Promise<{
    totalVisaApplication: number;
    totalVisaApplicationApproved: number;
    totalVisaApplicationFailed: number;
    totalVisaApplicationPending: number;
  }> {
    const { month, year, agencyId } = option;

    if (agencyId && consultationRequestIds.length === 0) {
      return {
        totalVisaApplication: 0,
        totalVisaApplicationApproved: 0,
        totalVisaApplicationFailed: 0,
        totalVisaApplicationPending: 0,
      };
    }

    const { startDate, endDate } = getStartAndEndDate(month, year);

    const endDateObj = new Date(getEndDate(endDate));

    const visaApplicationQueryBuilder = dataSource
      .createQueryBuilder('visaApplication')
      .where('visaApplication.created_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateObj,
      });

    if (agencyId) {
      visaApplicationQueryBuilder.andWhere(
        'visaApplication.consultation_request_id IN (:...consultationRequestIds)',
        {
          consultationRequestIds,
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

    const totalVisaApplicationPending = visaApplication.filter(
      (item) => item.status === VisaApplicationStatus.PENDING,
    ).length;

    const result = {
      totalVisaApplication,
      totalVisaApplicationApproved,
      totalVisaApplicationFailed,
      totalVisaApplicationPending,
    };

    return result;
  }

  async getTotalPaymentService(
    dataSource: Repository<PaymentService>,
    option: GetReportOverviewHelperDto,
    consultationRequestIds: number[],
  ): Promise<{
    totalSaleHold: number;
  }> {
    const { month, year, agencyId } = option;
    const { startDate, endDate } = getStartAndEndDate(month, year);

    const endDateObj = new Date(getEndDate(endDate));

    if (agencyId && consultationRequestIds.length === 0) {
      return {
        totalSaleHold: 0,
      };
    }

    const paymentServiceQueryBuilder = dataSource
      .createQueryBuilder('paymentService')
      .where('paymentService.status = :status', {
        status: PaymentServiceStatus.HOLD,
      })
      .andWhere('paymentService.created_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateObj,
      });

    if (agencyId) {
      paymentServiceQueryBuilder.andWhere(
        'paymentService.consultation_request_id IN (:...consultationRequestIds)',
        {
          consultationRequestIds,
        },
      );
    }

    const paymentServices = await paymentServiceQueryBuilder
      .select('paymentService.id')
      .addSelect(
        "paymentService.price_breakdown ->> 'agencyRevenue'",
        'agencyRevenue',
      )
      .getRawMany();

    const totalSaleHold = paymentServices.reduce((total, item) => {
      const revenue = new Decimal(item.agencyRevenue ?? 0);
      return total.plus(revenue);
    }, new Decimal(0));

    const result = {
      totalSaleHold,
    };

    return result;
  }

  async getTotalSystemFee(
    dataSource: Repository<PaymentService>,
    consultationRequestDataSource: Repository<ConsultationRequest>,
    option: GetReportStatisticsRequestDto,
  ): Promise<{ totalCollectionFee: number }> {
    const { startDate, endDate, agencyId } = option;
    const endDateReport = new Date(getEndDate(endDate));

    const consultationRequestIds: number[] = [];

    if (agencyId) {
      const consultationRequests = await consultationRequestDataSource
        .createQueryBuilder('consultationRequest')
        .leftJoinAndSelect('consultationRequest.agency', 'agency')
        .getMany();

      const consultationRequestByAgency = consultationRequests.filter(
        (item) => item.agency.id === agencyId,
      );

      consultationRequestIds.push(
        ...consultationRequestByAgency.map((item) => item.id),
      );

      if (consultationRequestIds.length === 0) {
        return { totalCollectionFee: 0 };
      }
    }

    const paymentServices = await dataSource
      .createQueryBuilder('paymentService')
      .where('paymentService.status = :status', {
        status: PaymentServiceStatus.COMPLETED,
      })
      .andWhere('paymentService.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate: endDateReport,
      })
      .andWhere(
        new Brackets((qb) => {
          if (agencyId) {
            qb.andWhere(
              'paymentService.consultation_request_id IN (:...consultationRequestIds)',
              { consultationRequestIds },
            );
          }
        }),
      )
      .select('paymentService.id')
      .addSelect("paymentService.price_breakdown ->> 'systemFee'", 'systemFee')
      .getRawMany();

    const totalSystemFee = paymentServices.reduce((total, item) => {
      return new Decimal(total).plus(new Decimal(item.systemFee ?? 0));
    }, new Decimal(0));

    return {
      totalCollectionFee: Number(totalSystemFee.toFixed(2)),
    };
  }
}
