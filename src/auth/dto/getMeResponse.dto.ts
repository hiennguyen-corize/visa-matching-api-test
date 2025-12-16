import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from 'src/users/types/user.type';

export class GetMeResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: null, nullable: true })
  userName: string | null;

  @ApiProperty({ example: '+840999999999' })
  phoneNumber: string;

  @ApiProperty({ example: 1 })
  role: UserRole;

  @ApiProperty({ example: null, nullable: true })
  avatar: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2025-04-25T10:00:21.026Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-04-25T10:00:21.026Z' })
  updatedAt: Date;
}
