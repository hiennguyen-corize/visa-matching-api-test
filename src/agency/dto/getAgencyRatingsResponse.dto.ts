import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';

class UserInfoDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;
}

export class ConsultationRequestInfoDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  location: string;
}

class AgencyRatings {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 4 })
  star: number;

  @ApiProperty({ example: 'Good service' })
  comment: string;

  @ApiProperty({ example: '2025-06-25T15:20:00.000Z' })
  createdAt: string;

  @ApiProperty({ type: UserInfoDto })
  user: UserInfoDto;

  @ApiProperty({ type: ConsultationRequestInfoDto })
  consultationRequest: ConsultationRequestInfoDto | null;
}

export class GetAgencyRatingResponseDto {
  @ApiProperty({ type: [AgencyRatings] })
  items: AgencyRatings[];

  @ApiProperty()
  meta: MetaResponseDto;
}
