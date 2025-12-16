import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class GetReportStatisticsRequestDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsString()
  startDate: string;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsString()
  endDate: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  agencyId: number;
}
