import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';
import * as dayjs from 'dayjs';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';

const optionalBooleanMapper = new Map([
  ['true', true],
  ['false', false],
]);
export class GetAllVisaServiceRequestDto extends PaginateRequestDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(1, 255)
  keySearch?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  minPrice: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxPrice: number;

  @ApiProperty({
    required: false,
    example: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  arrivalDate?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  visaTypeId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => optionalBooleanMapper.get(value))
  @IsBoolean()
  isOwner: boolean;
}
