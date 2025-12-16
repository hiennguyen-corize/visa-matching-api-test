import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SendDynamicMailRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  to: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  content: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  viewLink: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  subject?: string;
}
