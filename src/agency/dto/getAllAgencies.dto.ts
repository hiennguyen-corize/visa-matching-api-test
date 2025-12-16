import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  Min,
  Max,
  IsEnum,
  IsString,
} from 'class-validator';
import appConfig from 'src/config/app.config';
import { Sort } from 'src/agency/types/sortAgency';
import { Transform } from 'class-transformer';

export class GetAllAgenciesDto {
  @ApiProperty({ required: false, enum: Sort })
  @IsOptional()
  @IsEnum(Sort)
  sort: Sort;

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

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  searchName: string;
}
