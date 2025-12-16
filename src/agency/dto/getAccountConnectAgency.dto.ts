import { ApiProperty } from '@nestjs/swagger';

export class GetAccountConnectAgencyDto {
  @ApiProperty({
    type: String,
    example: 'https://connect.stripe.com/setup/s/acct_1xxxxxx',
  })
  url: string;

  @ApiProperty({ type: String, example: 'acct_xxxxxxxx' })
  accountId: string;
}
