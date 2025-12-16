import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsDateString,
  IsOptional,
  IsNumber,
  IsArray,
  ArrayNotEmpty,
  ArrayUnique,
} from 'class-validator';
import { IsFutureDate } from 'src/utils/validatorDate';

export class InfoApplicationDto {
  @ApiProperty()
  @IsString()
  firstName: string;

  @ApiProperty()
  @IsString()
  lastName: string;

  @ApiProperty()
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty()
  @IsString()
  nationality: string;

  @ApiProperty()
  @IsString()
  passportNumber: string;

  @ApiProperty()
  @IsDateString()
  @IsFutureDate()
  passportExpiry: string;

  @ApiProperty()
  @IsString()
  visaType: string;

  @ApiProperty()
  @IsString()
  destinationCountry: string;

  @ApiProperty()
  @IsDateString()
  travelDate: string;

  @ApiProperty()
  @IsDateString()
  returnDate: string;

  @ApiProperty()
  @IsString()
  address: string;

  @ApiProperty()
  @IsString()
  phone: string;

  @ApiProperty()
  @IsString()
  email: string;

  @ApiProperty()
  @IsString()
  purpose: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  passportScanId: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  photoId: number;

  @ApiProperty({ type: [Number] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  supportingDocIds: number[];
}
