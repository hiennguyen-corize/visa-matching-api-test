import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MinLength,
  IsIn,
  IsString,
  ValidateIf,
  IsBoolean,
} from 'class-validator';
import { UserRole } from '../types/user.type';
import { userErrorMessages } from '../user.error';
import { ApiProperty } from '@nestjs/swagger';
import { IsStrictBoolean } from 'src/decorators/strictBoolean.decorator';

export class CreateUserRequestDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail(
    {},
    {
      message: userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
    },
  )
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: userErrorMessages.PASSWORD_SHOULD_NOT_BE_EMPTY })
  @MinLength(6)
  password: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({
    description: 'User phone number',
  })
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({
    description: 'User role',
    example: UserRole.USER,
  })
  @IsIn([UserRole.USER, UserRole.AGENCY, UserRole.SUPPORTER])
  role?: UserRole;

  @ApiProperty({
    description: 'The URL of the avatar',
  })
  @IsOptional()
  @IsNotEmpty()
  avatar?: string;

  @ApiProperty()
  @IsStrictBoolean(userErrorMessages.AGREED_TERMS_MUST_BE_A_BOOLEAN_VALUE)
  agreedTerms: boolean;

  @ApiProperty({
    description: 'Company name (required if role is AGENCY)',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.AGENCY)
  @IsString()
  @IsNotEmpty()
  company?: string;

  @ApiProperty({
    description: 'Business registration number (required if role is AGENCY)',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.AGENCY)
  @IsString()
  @IsNotEmpty()
  businessNumber?: string;

  @ApiProperty({
    description: 'Bank account information (required if role is AGENCY)',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.AGENCY)
  @IsString()
  @IsOptional()
  bankAccountInfo?: string;

  @ApiProperty({
    description: 'Business address (required if role is AGENCY)',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.AGENCY)
  @IsString()
  @IsNotEmpty()
  address?: string;

  @ApiProperty({
    description: 'Business registration number (required if role is USER)',
    required: false,
  })
  @ValidateIf((o) => o.role === UserRole.USER)
  @IsStrictBoolean(userErrorMessages.IS_BUSINESS_MUST_BE_A_BOOLEAN_VALUE)
  isBusiness: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
