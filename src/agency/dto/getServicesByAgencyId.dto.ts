import { ApiProperty } from '@nestjs/swagger';

export class GetServicesByAgencyIdDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  isPublic: boolean;

  @ApiProperty()
  processing: string;
}
