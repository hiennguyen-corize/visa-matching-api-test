import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  Min,
  Max,
  IsString,
  IsEnum,
} from 'class-validator';
import appConfig from 'src/config/app.config';
import { Transform } from 'class-transformer';

export const SortOrder = {
  ASC: 'ASC',
  DESC: 'DESC',
} as const;

export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

export class PaginateRequestDto {
  @ApiProperty({ required: false, default: appConfig.apiLimitDefault })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Transform(({ value }) => parseInt(value))
  limit: number = appConfig.apiLimitDefault;

  @ApiProperty({ required: false, default: appConfig.apiPageDefault })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => parseInt(value))
  page: number = appConfig.apiPageDefault;

  @ApiProperty({ required: false, enum: SortOrder })
  @IsOptional()
  @IsString()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;
}
