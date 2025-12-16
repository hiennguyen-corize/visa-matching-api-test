import {
  IsOptional,
  IsEnum,
  IsArray,
  IsObject,
  IsInt,
  IsEmail,
  IsString,
  IsISO8601,
} from 'class-validator';
import { VisaFileType } from 'src/visaAttachmentFile/types/visaFileType.type';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateVisaAttachmentFileDto {
  @IsInt()
  fileId: number;

  @IsEnum(VisaFileType)
  type: VisaFileType;
}

export class UpdateVisaApplicationProgressDto {
  @IsObject()
  progress: object;
}

export class InfoApplicationDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsInt()
  @IsOptional()
  photoId?: number;

  @IsString()
  @IsOptional()
  purpose?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  visaType?: string;

  @IsISO8601()
  @IsOptional()
  returnDate?: string;

  @IsISO8601()
  @IsOptional()
  travelDate?: string;

  @IsISO8601()
  @IsOptional()
  dateOfBirth?: string;

  @IsString()
  @IsOptional()
  nationality?: string;

  @IsISO8601()
  @IsOptional()
  passportExpiry?: string;

  @IsString()
  @IsOptional()
  passportNumber?: string;

  @IsInt()
  @IsOptional()
  passportScanId?: number;

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  supportingDocIds?: number[];

  @IsString()
  @IsOptional()
  destinationCountry?: string;
}

export class UpdateVisaApplicationDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  infoApplication?: InfoApplicationDto;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  serviceIds?: number[];
}
