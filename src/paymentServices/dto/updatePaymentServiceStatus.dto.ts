import { ApiProperty } from '@nestjs/swagger';
import { PaymentServiceStatus } from '../types/paymentService.type';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdatePaymentServiceStatusRequestDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsEnum(PaymentServiceStatus)
  status: PaymentServiceStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rejectReason?: string;
}
