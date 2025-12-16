import { ApiProperty } from '@nestjs/swagger';

export class GetReportOverviewHelperResponse {
  @ApiProperty()
  totalConsultationRequest: number;

  @ApiProperty()
  totalVisaApplication: number;

  @ApiProperty()
  totalVisaApplicationFailed: number;

  @ApiProperty()
  totalVisaApplicationApproved: number;

  @ApiProperty()
  totalConsultationRequestCanceled: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  totalRevenueHold: number;

  @ApiProperty()
  totalRevenuePending: number;
}

export class GetReportOverviewResponse {
  @ApiProperty()
  data: GetReportOverviewHelperResponse;

  @ApiProperty()
  month: number;
}
