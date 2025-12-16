import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpdateUserRequestDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  userName: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  fullName: string;

  @ApiProperty({
    description: 'User phone number',
    example: '+840999999999',
  })
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({
    description: 'The URL of the avatar',
  })
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  avatar?: string;
}
