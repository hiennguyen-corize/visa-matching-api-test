import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsString } from 'class-validator';
import { NotificationType } from 'src/notifications/types/notificationType.type';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';

export class CreateNotificationDto {
  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  authorId: number;

  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  receiverId: number;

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
