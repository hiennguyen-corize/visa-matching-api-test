import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateComplaintRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  description: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  consultationId: number;
}
