import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { PaymentServiceStatus } from '../types/paymentService.type';

export class UpdatePaymentServiceStatusDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsEnum(PaymentServiceStatus)
  status: PaymentServiceStatus;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  stripePaymentIntentId: string;
}
