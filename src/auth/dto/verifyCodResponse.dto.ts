import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';

export class VerifyCodeResponseDto {
  @ApiProperty()
  @IsNumber()
  verifiedCodeId: number;
}
