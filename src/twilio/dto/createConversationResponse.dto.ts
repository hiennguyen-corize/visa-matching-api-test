import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateConversationResponseDto {
  @ApiProperty()
  @IsString()
  @Type(() => String)
  message?: string;

  @ApiProperty()
  @IsString()
  @Type(() => String)
  conversationSid: string;
}
