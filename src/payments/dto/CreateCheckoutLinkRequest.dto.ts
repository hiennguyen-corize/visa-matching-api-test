import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNumber, ArrayNotEmpty } from 'class-validator';

export class CreateCheckoutLinkRequestDto {
  @ApiProperty({
    description: 'List of service IDs to be included in the payment',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @ArrayNotEmpty()
  serviceIds: number[];

  @ApiProperty({
    description: 'ID of the consultation for which the payment is being made',
    example: 456,
  })
  @IsNumber()
  consultationId: number;
}
