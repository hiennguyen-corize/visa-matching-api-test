import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { userErrorMessages } from 'src/users/user.error';

export class ChangePasswordRequestDto {
  @ApiProperty({
    example: 123,
    description: `ID of the verified code returned from the verify-code API after OTP verification.
         This ensures the user has successfully verified their identity before resetting the password.`,
  })
  @IsNotEmpty()
  @IsInt()
  verifiedCodeId?: number;

  @ApiProperty()
  @IsNotEmpty({ message: userErrorMessages.PASSWORD_SHOULD_NOT_BE_EMPTY })
  @MinLength(6)
  @IsString()
  @Type(() => String)
  newPassword: string;
}
