import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber } from 'class-validator';

export class GetReportOverviewHelperDto {
  @ApiProperty({ required: true })
  @IsNumber()
  @Type(() => Number)
  month: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Type(() => Number)
  year: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Type(() => Number)
  agencyId: number;
}
