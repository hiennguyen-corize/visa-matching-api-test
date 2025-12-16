import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { IsStrictBoolean } from 'src/decorators/strictBoolean.decorator';
import { visaServiceError } from '../visaService.error';

export class CreateVisaServiceRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  price: number;

  @ApiProperty({ example: '3-5' })
  @IsString()
  @IsNotEmpty()
  processing: string;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  fileId: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  description: string;

  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  visaTypeId: number;

  @ApiProperty()
  @IsNumber()
  @Type(() => Number)
  prefectureId: number;

  @ApiProperty({ example: '{"passport": true, "photo": "4x6"}' })
  @IsObject()
  requirement: object;

  @ApiProperty()
  @IsStrictBoolean(visaServiceError.IS_PUBLIC_MUST_BE_BOOLEAN)
  isPublic: boolean;
}
