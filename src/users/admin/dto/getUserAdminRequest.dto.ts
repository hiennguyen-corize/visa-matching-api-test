import { IsEmail, IsOptional, IsString } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { userErrorMessages } from 'src/users/user.error';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';

export class GetUserAdminRequestDto extends PaginateRequestDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Type(() => String)
  keyword?: string;

  @ApiProperty({
    required: false,
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsOptional()
  @IsEmail(
    {},
    {
      message: userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
    },
  )
  email?: string;
}
