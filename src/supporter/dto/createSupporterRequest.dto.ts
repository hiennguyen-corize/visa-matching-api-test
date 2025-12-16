import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { supporterErrorMessages } from '../supporter.error';

export class CreateSupporterRequestDto {
  @ApiProperty({
    description: 'Supporter email address',
    example: 'user@example.com',
  })
  @IsEmail(
    {},
    {
      message: supporterErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
    },
  )
  email: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({
    description: 'Supporter phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiProperty({
    description: 'The URL of the avatar',
    required: false,
  })
  @IsOptional()
  avatar?: string;

  @ApiProperty({
    description: 'Company name',
    required: false,
  })
  @IsString()
  @IsOptional()
  company?: string;

  @ApiProperty({
    description: 'Business registration number',
    required: false,
  })
  @IsString()
  @IsOptional()
  businessNumber?: string;

  @ApiProperty({
    description: 'Business address',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'Array of consultation request IDs to assign to supporter',
    required: false,
    type: [Number],
    example: [1, 2, 3],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Type(() => Number)
  consultationRequestIds?: number[];
}
