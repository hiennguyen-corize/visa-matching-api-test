import { ApiProperty } from '@nestjs/swagger';
import {
  PaymentServiceStatus,
  PriceBreakdown,
} from 'src/paymentServices/types/paymentService.type';

class ServiceResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  paymentServiceId: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  fixedPrice: number;

  @ApiProperty()
  dueDate: Date;

  @ApiProperty()
  note: string;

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
  priceBreakdown?: PriceBreakdown;
}

export class CreatePaymentServiceResponseDto {
  @ApiProperty()
  consultationId: number;

  @ApiProperty()
  agencyId: number;

  @ApiProperty({ type: [ServiceResponse] })
  services: ServiceResponse[] = [];

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  visaApplicationId: number;

  @ApiProperty()
  status?: PaymentServiceStatus;
}
