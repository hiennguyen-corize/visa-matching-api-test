import { ApiProperty } from '@nestjs/swagger';

class UserResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phoneNumber: string;

  @ApiProperty()
  userName: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  avatar: string;
}

class NotificationResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  isRead: boolean;

  @ApiProperty()
  type: string;

  @ApiProperty({ type: () => UserResponseDto })
  receiver: UserResponseDto;

  @ApiProperty({ type: () => UserResponseDto })
  author: UserResponseDto;
}

export class GetNotificationsResponseDto {
  @ApiProperty({ type: [NotificationResponseDto] })
  data: NotificationResponseDto[];

  @ApiProperty()
  nextCursor: number | null;

  @ApiProperty()
  hasMore: boolean;
}
