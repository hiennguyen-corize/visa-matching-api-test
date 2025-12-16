import { ApiProperty } from '@nestjs/swagger';

export class GetCreateAccountConnectStripeDto {
  @ApiProperty({
    type: String,
    example: 'accs_secret__example1234567890',
  })
  client_secret: string;
}
