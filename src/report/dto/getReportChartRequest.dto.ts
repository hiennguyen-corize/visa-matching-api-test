import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional } from 'class-validator';

export class GetReportChartDto {
  @ApiProperty({ required: true })
  @IsNumber()
  @Type(() => Number)
  year: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  agencyId: number;
}
