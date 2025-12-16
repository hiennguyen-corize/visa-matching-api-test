import { ApiProperty } from '@nestjs/swagger';

class UserDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty({ nullable: true })
  fullName: string | null;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty({ nullable: true })
  avatar: string | null;
}

class AgencyDto {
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
  language: string[] | null;

  @ApiProperty({ type: Object, nullable: true })
  infoDetail: object | null;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ type: () => UserDto })
  user: UserDto;
}

class VisaTypeDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

class PrefectureDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  regionId: number;
}

class RegionDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

export class GetServiceByIdResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  thumbnail: string;

  @ApiProperty({ type: Object })
  requirement: object;

  @ApiProperty()
  price: number;

  @ApiProperty()
  isPublic: boolean;

  @ApiProperty()
  processing: string;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ type: () => VisaTypeDto })
  visaType: VisaTypeDto;

  @ApiProperty({ type: () => AgencyDto })
  agency: AgencyDto;

  @ApiProperty({ type: () => PrefectureDto })
  prefecture: PrefectureDto;

  @ApiProperty({ type: () => RegionDto })
  region: RegionDto;

  @ApiProperty({ example: 3 })
  rating: number;

  @ApiProperty({ example: 10 })
  totalReviews: number;
}
