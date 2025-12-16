import { ApiProperty } from '@nestjs/swagger';

export class GetPaymentServicesDueDayResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  visaApplicationId: number;
}

export class GetMailContentPaymentService {
  @ApiProperty()
  oneDayLeft: string;

  @ApiProperty()
  today: string;

  @ApiProperty()
  expired: string;
}
