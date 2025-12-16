import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';

export class CreatePaymentRefundsDto {
  @ApiProperty()
  @IsNotEmpty()
  @Type(() => Number)
  paymentServiceId: number;
}
