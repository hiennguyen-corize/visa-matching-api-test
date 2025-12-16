import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class InfoApplicationCommentRequestDto {
  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  firstName?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  lastName?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  dateOfBirth?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  nationality?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  passportNumber?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  passportExpiry?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  visaType?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  destinationCountry?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  travelDate?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  returnDate?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  phone?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  email?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  purpose?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  passportScanId?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  photoId?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  supportingDocIds?: string;
}
