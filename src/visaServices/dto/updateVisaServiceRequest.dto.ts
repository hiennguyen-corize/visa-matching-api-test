import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateVisaServiceRequestDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @IsNotEmpty()
  fileId: number;

  @ApiProperty({
    example: {
      countries: ['vietnam', 'thailand', 'singapore'],
      documentRequire: [
        'Visa Card',
        'Citizen Identification Card',
        'Visa Application',
      ],
      faq: [
        {
          question: 'What is the processing time?',
          answer: 'The processing time is 3-5 business days.',
        },
      ],
    },
    required: false,
  })
  @IsOptional()
  @IsObject()
  requirement: object;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(0)
  price: number;

  @ApiProperty({ example: '3-5 days', required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  processing: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  visaTypeId: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  prefectureId: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPublic: boolean;
}
