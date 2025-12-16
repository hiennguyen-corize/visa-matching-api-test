import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString } from 'class-validator';

export class CreateCheckoutLinkResponseDto {
  @ApiProperty()
  @IsString()
  @Type(() => String)
  url: string;
}
