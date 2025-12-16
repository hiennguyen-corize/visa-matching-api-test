import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateVisaAttachmentFileRequestDto {
  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  fileId: number;

  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  visaApplicationId: number;
}
