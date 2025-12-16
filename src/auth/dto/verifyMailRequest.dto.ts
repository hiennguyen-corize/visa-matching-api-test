import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { userErrorMessages } from 'src/users/user.error';

export class VerifyMailRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsEmail(
    {},
    {
      message: userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
    },
  )
  email: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  code: string;
}
