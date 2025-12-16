import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';

class RegionResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

class VisaTypeResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

class AgencyResponseDto {
  @ApiProperty()
  id: number;
}
class ServiceDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  thumbnail: string;

  @ApiProperty()
  requirement: object;

  @ApiProperty()
  price: number;

  @ApiProperty()
  processing: string;

  @ApiProperty()
  isPublic: boolean;

  @ApiProperty()
  description: string;

  @ApiProperty()
  visaType: VisaTypeResponseDto;

  @ApiProperty()
  agency: AgencyResponseDto;

  @ApiProperty()
  region: RegionResponseDto;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({ example: 10 })
  totalReviews: number;
}

export class GetAllVisaServiceResponseDto {
  @ApiProperty({ type: [ServiceDto] })
  items: ServiceDto[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
