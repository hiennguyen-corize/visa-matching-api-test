import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { regex } from 'src/common/regex/regex';
import { agencyErrorMessages } from '../agency.error';
import { InfoDetail } from './infoDetail.dto';
import { UpdateUserRequestDto } from 'src/users/dto/updateUserRequest.dto';

export class UpdateAgencyRequestDto {
  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  company: string;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  @Matches(regex.NUMERIC_ONLY, {
    message: agencyErrorMessages.BUSINESS_NUMBER_MUST_CONTAIN_ONLY_DIGIT,
  })
  businessNumber: string;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  address: string;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @Length(1, 50)
  bankAccountInfo: string;

  @ApiProperty()
  @IsOptional()
  infoDetail: InfoDetail;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  language: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  user: UpdateUserRequestDto;
}
