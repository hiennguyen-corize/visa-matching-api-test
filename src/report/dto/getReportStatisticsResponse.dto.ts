import { ApiProperty } from '@nestjs/swagger';

export class GetReportStatisticsResponseDto {
  @ApiProperty()
  totalSaleHold: number;

  @ApiProperty()
  totalConsultation: number;

  @ApiProperty()
  totalVisaApplication: number;

  @ApiProperty()
  totalVisaPending: number;

  @ApiProperty()
  totalVisaIssued: number;

  @ApiProperty()
  totalCollectionFee: number;
}
