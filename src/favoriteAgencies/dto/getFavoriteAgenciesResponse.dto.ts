import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';

export class AgencyResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  company: string;

  @ApiProperty()
  businessNumber: string;

  @ApiProperty()
  address: string;

  @ApiProperty()
  bankAccountInfo: string;

  @ApiProperty({ type: [String], nullable: true })
  language: string[];

  @ApiProperty()
  description: string;
}

export class GetFavoriteAgenciesResponseDto {
  @ApiProperty({ type: [AgencyResponse] })
  items: AgencyResponse[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
