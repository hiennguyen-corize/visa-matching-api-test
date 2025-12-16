import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsString } from 'class-validator';
import { NotificationType } from 'src/notifications/types/notificationType.type';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { User } from 'src/users/entities/user.entity';

export class CreateNotificationVisaApplicationRequestDto {
  @ApiProperty()
  @Type(() => User)
  author: User;

  @ApiProperty()
  @Type(() => User)
  receiver: User;

  @ApiProperty()
  @IsString()
  @Type(() => String)
  title?: string;

  @ApiProperty()
  @IsString()
  @Type(() => String)
  content?: string;

  @ApiProperty()
  @IsBoolean()
  @Type(() => Boolean)
  isRead?: boolean;

  @ApiProperty()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiProperty()
  @IsEnum(NotificationStatusType)
  status?: NotificationStatusType;

  @ApiProperty()
  data?: object;
}
