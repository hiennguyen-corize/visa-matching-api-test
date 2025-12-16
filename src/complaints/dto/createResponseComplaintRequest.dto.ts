import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateResponseComplaintRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  description: string;
}
