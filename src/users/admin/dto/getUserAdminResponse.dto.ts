import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { UserRole } from 'src/users/types/user.type';

class User {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: 'test', nullable: true })
  userName: string | null;

  @ApiProperty({ example: 'test', nullable: true })
  fullName: string | null;

  @ApiProperty({ example: '+840999999999', nullable: true })
  phoneNumber: string | null;

  @ApiProperty({ example: UserRole.USER })
  role: UserRole;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: true })
  isBusiness: boolean;

  @ApiProperty({ example: true })
  agreedTerms: boolean;

  @ApiProperty({ example: null, nullable: true })
  avatar: string | null;

  @ApiProperty({ example: '2025-06-25T15:20:00.000Z' })
  createdAt: string;
}

export class GetAllUserAdminResponseDto {
  @ApiProperty({ type: [User] })
  items: User[];

  @ApiProperty()
  meta: MetaResponseDto;
}
