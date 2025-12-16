import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { ConsultationRequestInfoDto } from 'src/users/dto/getUserRatingsResponse.dto';

class UserInfoDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: 'JohnDoe' })
  userName: string;

  @ApiProperty({ example: 'John Doe' })
  fullName: string;

  @ApiProperty({ example: 'https://example.com/image.png' })
  avatar: string;
}

class AgencyInfoDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: UserInfoDto })
  user: UserInfoDto;
}

export class Reply {
  @ApiProperty()
  isAgency: boolean;

  @ApiProperty()
  content: string;

  @ApiProperty()
  createdAt: Date;
}

export class RatingReply {
  @ApiProperty({ type: [Reply] })
  data: Reply[];
}

class RatingItemDto {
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

  @ApiProperty({ type: AgencyInfoDto })
  agency: AgencyInfoDto;

  @ApiProperty({ type: ConsultationRequestInfoDto })
  consultationRequest: ConsultationRequestInfoDto | null;

  @ApiProperty({ type: RatingReply })
  reply: RatingReply;
}

export class GetAllRatingResponseDto {
  @ApiProperty({ type: [RatingItemDto] })
  items: RatingItemDto[];

  @ApiProperty()
  meta: MetaResponseDto;
}
