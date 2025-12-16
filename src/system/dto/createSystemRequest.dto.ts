import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

class SystemDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  value: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;
}

export class CreateSystemRequestDto {
  @ApiProperty({
    example: [
      {
        key: 'key',
        value: 'value',
        isPrivate: false,
      },
    ],
  })
  @IsNotEmpty()
  @IsArray()
  data: SystemDto[];
}
