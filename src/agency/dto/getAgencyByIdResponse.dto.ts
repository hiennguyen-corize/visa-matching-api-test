import { ApiProperty } from '@nestjs/swagger';

class UserDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty({ nullable: true })
  deletedAt: string | null;

  @ApiProperty()
  email: string;

  @ApiProperty()
  userName: string;

  @ApiProperty({ nullable: true })
  fullName: string | null;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  role: number;

  @ApiProperty({ nullable: true })
  avatar: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  isBusiness: boolean;

  @ApiProperty()
  agreedTerms: boolean;
}

export class GetAgencyByIdResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty({ nullable: true })
  deletedAt: string | null;

  @ApiProperty({ nullable: true })
  company: string | null;

  @ApiProperty({ nullable: true })
  businessNumber: string | null;

  @ApiProperty({ nullable: true })
  address: string | null;

  @ApiProperty({ nullable: true })
  bankAccountInfo: string | null;

  @ApiProperty({ type: [String], nullable: true })
  language: string[] | null;

  @ApiProperty({ type: Object, nullable: true })
  infoDetail: object | null;

  @ApiProperty({ nullable: true })
  description: string | null;

  @ApiProperty({ type: () => UserDto })
  user: UserDto;

  @ApiProperty({ type: Number, example: 3.33 })
  rating: number;

  @ApiProperty({ type: Number, example: 10 })
  totalReviews: number;
}
