import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { Repository } from 'typeorm';
import { GetReportStatisticsRequestDto } from './dto/getReportStatisticsRequest.dto';
import { PaymentService } from 'src/paymentServices/entities/paymentService.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { reportErrorMessages } from './report.errror';
import { ReportHelper } from './helper/report.helper';
import { GetReportStatisticsResponseDto } from './dto/getReportStatisticsResponse.dto';
import {
  compareDate,
  getStartAndEndDate,
  MONTH_OF_YEAR,
} from 'src/utils/getDate';
import { GetReportChartDto } from './dto/getReportChartRequest.dto';
import {
  GetReportChartHelperResponse,
  GetReportChartResponseDto,
} from './dto/getReportChartResponse.dto';
import { GetReportOverviewHelperDto } from 'src/agency/dto/getReportOverviewHelper.dto';
import { logger } from 'src/config/logger.config';
import { User } from 'src/users/entities/user.entity';
import { UserRole } from 'src/users/types/user.type';

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepository: Repository<VisaApplication>,
    @InjectRepository(ConsultationRequest)
    private readonly consultationRequestRepository: Repository<ConsultationRequest>,
    @InjectRepository(PaymentService)
    private readonly paymentServiceRepository: Repository<PaymentService>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,

    private readonly reportHelper: ReportHelper,
  ) {}

  async getReportStatistics(
    payload: GetReportStatisticsRequestDto,
    user: User,
  ): Promise<GetReportStatisticsResponseDto> {
    try {
      const { startDate, endDate, agencyId } = payload;

      const isValidDateRange = compareDate(startDate, endDate);
      if (!isValidDateRange) {
        throw new BadRequestException(reportErrorMessages.INVALID_DATE_RANGE);
      }

      if (agencyId) {
        const agency = await this.agencyRepository.findOne({
          where: {
            id: agencyId,
          },
          relations: ['user'],
        });

        if (!agency) {
          throw new NotFoundException(reportErrorMessages.AGENCY_NOT_FOUND);
        }

        if (user.role === UserRole.AGENCY && agency.user.id !== user.id) {
          throw new BadRequestException(reportErrorMessages.INVALID_AGENCY_ID);
        }
      }

      const { totalSaleHold, totalConsultation } =
        await this.reportHelper.getSaleOnHoldReport(
          this.paymentServiceRepository,
          this.consultationRequestRepository,
          payload,
        );

      const { totalVisaApplication, totalVisaPending, totalVisaIssued } =
        await this.reportHelper.getVisaApplicationReport(
          this.visaApplicationRepository,
          this.consultationRequestRepository,
          payload,
        );

      const { totalCollectionFee } = await this.reportHelper.getTotalSystemFee(
        this.paymentServiceRepository,
        this.consultationRequestRepository,
        payload,
      );

      return {
        totalSaleHold,
        totalConsultation,
        totalVisaApplication,
        totalVisaPending,
        totalVisaIssued,
        totalCollectionFee,
      };
    } catch (error) {
      logger.error(`[GET] - {report/statistics} - ${error}`);
      throw new BadRequestException(reportErrorMessages.REPORT_ERROR);
    }
  }

  async getReportChart(
    options: GetReportChartDto,
    user: User,
  ): Promise<GetReportChartResponseDto[]> {
    try {
      const { year, agencyId } = options;

      if (agencyId) {
        const agency = await this.agencyRepository.findOne({
          where: {
            id: agencyId,
          },
          relations: ['user'],
        });

        if (!agency) {
          throw new NotFoundException(reportErrorMessages.AGENCY_NOT_FOUND);
        }

        if (user.role === UserRole.AGENCY && agency.user.id !== user.id) {
          throw new BadRequestException(reportErrorMessages.INVALID_AGENCY_ID);
        }
      }

      const promiseReport: Promise<GetReportChartResponseDto>[] =
        MONTH_OF_YEAR.map(async (month) => {
          const helperOptions: GetReportOverviewHelperDto = {
            month,
            year,
            agencyId,
          };

          const {
            totalConsultationRequest,
            totalConsultationRequestCanceled,
            consultationRequestIds,
          } = await this.reportHelper.getTotalConsultationRequest(
            this.consultationRequestRepository,
            helperOptions,
          );

          const {
            totalVisaApplication,
            totalVisaApplicationApproved,
            totalVisaApplicationFailed,
            totalVisaApplicationPending,
          } = await this.reportHelper.getTotalVisaApplication(
            this.visaApplicationRepository,
            helperOptions,
            consultationRequestIds,
          );

          const { totalSaleHold } =
            await this.reportHelper.getTotalPaymentService(
              this.paymentServiceRepository,
              helperOptions,
              consultationRequestIds,
            );

          const { startDate, endDate } = getStartAndEndDate(month, year);
          const { totalCollectionFee } =
            await this.reportHelper.getTotalSystemFee(
              this.paymentServiceRepository,
              this.consultationRequestRepository,
              {
                startDate,
                endDate,
                agencyId: options.agencyId,
              },
            );

          const reportResult: GetReportChartHelperResponse = {
            totalConsultationRequest,
            totalVisaApplication,
            totalVisaApplicationApproved,
            totalVisaApplicationFailed,
            totalConsultationRequestCanceled,
            totalVisaApplicationPending,
            totalSaleHold,
            totalCollectionFee,
          };

          const result: GetReportChartResponseDto = {
            month,
            data: reportResult,
          };

          return result;
        });

      return Promise.all(promiseReport);
    } catch (error) {
      logger.error(`[GET] - {report/chart} - ${error}`);
      throw new BadRequestException(reportErrorMessages.REPORT_ERROR);
    }
  }
}
