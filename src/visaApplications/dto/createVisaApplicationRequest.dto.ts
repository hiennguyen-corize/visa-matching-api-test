import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { InfoApplicationDto } from './infoApplication.dto';
import { Type } from 'class-transformer';

export class CreateVisaApplicationRequestDto {
  @ApiProperty({ type: [Number], required: false, nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(20)
  @IsNumber({}, { each: true })
  serviceIds?: number[] | null;

  @ApiProperty({ type: InfoApplicationDto })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => InfoApplicationDto)
  infoApplication: InfoApplicationDto;

  @ApiProperty()
  @IsNumber()
  @Min(1)
  consultationRequestId: number;
}
