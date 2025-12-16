import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class VerifyCodeRequestDto {
  @ApiProperty()
  @IsString()
  code: string;
}
