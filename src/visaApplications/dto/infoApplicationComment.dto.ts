import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CommentVisaApplication {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  comment: string;

  @ApiProperty({ name: 'created_at' })
  createdAt?: Date;
}

export function CommentVisaList() {
  return applyDecorators(
    ApiPropertyOptional({ type: [CommentVisaApplication] }),
    IsArray(),
    IsOptional(),
    ValidateNested({ each: true }),
    Type(() => CommentVisaApplication),
  );
}

export const infoApplicationFields = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'nationality',
  'passportNumber',
  'passportExpiry',
  'visaType',
  'destinationCountry',
  'travelDate',
  'returnDate',
  'phone',
  'email',
  'purpose',
  'passportScanId',
  'photoId',
  'supportingDocIds',
];

export class InfoApplicationCommentDto {
  @CommentVisaList() firstName?: CommentVisaApplication[];

  @CommentVisaList() lastName?: CommentVisaApplication[];

  @CommentVisaList() dateOfBirth?: CommentVisaApplication[];

  @CommentVisaList() nationality?: CommentVisaApplication[];

  @CommentVisaList() passportNumber?: CommentVisaApplication[];

  @CommentVisaList() passportExpiry?: CommentVisaApplication[];

  @CommentVisaList() visaType?: CommentVisaApplication[];

  @CommentVisaList() destinationCountry?: CommentVisaApplication[];

  @CommentVisaList() travelDate?: CommentVisaApplication[];

  @CommentVisaList() returnDate?: CommentVisaApplication[];

  @CommentVisaList() phone?: CommentVisaApplication[];

  @CommentVisaList() email?: CommentVisaApplication[];

  @CommentVisaList() purpose?: CommentVisaApplication[];

  @CommentVisaList() passportScanId?: CommentVisaApplication[];

  @CommentVisaList() photoId?: CommentVisaApplication[];

  @CommentVisaList() supportingDocIds?: CommentVisaApplication[];
}
