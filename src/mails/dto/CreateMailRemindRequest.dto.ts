import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateMailRemindRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  consultationId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  content: string;
}
