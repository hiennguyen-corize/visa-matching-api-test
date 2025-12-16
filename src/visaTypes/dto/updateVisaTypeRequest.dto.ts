import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { VisaTermType } from '../types/visaType.type';
import { Type } from 'class-transformer';
import { CheckListDto, CheckListExample } from './visaType.dto';
import { IsValidCheckList } from 'src/utils/validatorVisaType';

export class VisaTypeTranslations {
  @ApiProperty({ required: true })
  @IsString()
  @IsNotEmpty()
  en: object;

  @ApiProperty({ required: true })
  @IsString()
  @IsNotEmpty()
  ja: object;
}

export class UpdateVisaTypeRequestDto {
  @ApiProperty({ required: false })
  @IsOptional()
  translations?: VisaTypeTranslations;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ enum: VisaTermType })
  @IsOptional()
  @IsEnum(VisaTermType)
  type?: VisaTermType;

  @ApiProperty({
    type: CheckListDto,
    example: {
      checkList: CheckListExample,
    },
  })
  @IsObject()
  @Type(() => CheckListDto)
  @IsOptional()
  @IsValidCheckList()
  documentsRequired?: CheckListDto;
}
