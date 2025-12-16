import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Max,
} from 'class-validator';
import { PriceBreakdown } from 'src/paymentServices/types/paymentService.type';

export class CreatePaymentServiceRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  consultationId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  serviceId: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  note?: string;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @IsPositive()
  @Max(99_999_999.99)
  fixedPrice?: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsDateString()
  @Type(() => String)
  dueDate: Date;

  @ApiProperty({
    type: 'object',
    required: false,
    example: {
      stripeFeeRate: 2.9,
      stripeFee: 2.9,
      systemFeeRate: 10,
      systemFee: 10,
      stripeFixedFee: 0.3,
      agencyRevenue: 86.8,
      userCharge: 100,
    },
  })
  @IsOptional()
  @IsObject()
  priceBreakdown?: PriceBreakdown;
}
