import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ResetPasswordRequestDto {
  @ApiProperty({
    example: 123,
    description: `ID of the verified code returned from the verify-code API after OTP verification.
      This ensures the user has successfully verified their identity before resetting the password.`,
  })
  @IsNotEmpty()
  @IsInt()
  verifiedCodeId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  newPassword: string;
}
