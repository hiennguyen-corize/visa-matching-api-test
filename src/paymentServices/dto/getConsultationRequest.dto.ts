import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional } from 'class-validator';

export class GetConsultationRequestDto {
  @ApiProperty({ required: false })
  @IsArray()
  @IsOptional()
  includeServiceIds?: number[];
}
