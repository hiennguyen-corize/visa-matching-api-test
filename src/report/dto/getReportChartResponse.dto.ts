import { ApiProperty } from '@nestjs/swagger';

export class GetReportChartHelperResponse {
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
  totalVisaApplicationPending: number;

  @ApiProperty()
  totalSaleHold: number;

  @ApiProperty()
  totalCollectionFee: number;
}

export class GetReportChartResponseDto {
  @ApiProperty()
  data: GetReportChartHelperResponse;

  @ApiProperty()
  month: number;
}
