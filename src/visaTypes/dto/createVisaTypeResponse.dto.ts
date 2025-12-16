import { ApiProperty } from '@nestjs/swagger';
import { VisaTermType } from '../types/visaType.type';

export class CreateVisaTypeResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  type: VisaTermType;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}
