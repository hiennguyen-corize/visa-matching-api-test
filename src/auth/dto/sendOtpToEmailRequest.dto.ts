import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';
import { userErrorMessages } from 'src/users/user.error';

export class SendOtpToEmailRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsEmail(
    {},
    {
      message: userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
    },
  )
  email: string;
}
