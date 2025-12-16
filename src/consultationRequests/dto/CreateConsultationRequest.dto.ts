import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsValidCheckList } from 'src/utils/validatorVisaType';
import { CheckListExample } from '../consultationRequest.mock';

export class OptionDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  checked: boolean;
}
export class DocumentItemDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ default: false })
  @IsBoolean()
  checked: boolean;

  @ApiProperty({ type: [OptionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OptionDto)
  options: OptionDto[];
}
export class DocumentGroupDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ type: [DocumentItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentItemDto)
  documents: DocumentItemDto[];
}

export class TypeGroupDto {
  @ApiProperty()
  @IsString()
  typeGroup: string;

  @ApiProperty({ type: [DocumentGroupDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentGroupDto)
  documentGroups: DocumentGroupDto[];
}

export class CheckListDto {
  @ApiProperty({ type: [TypeGroupDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TypeGroupDto)
  checkList: TypeGroupDto[];
}
export class CreateConsultationRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  agencyId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Type(() => String)
  fullName: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  location?: string;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  visaType: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  @Type(() => Boolean)
  hasPassport: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsDateString()
  @Type(() => String)
  travelDate: Date;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Type(() => String)
  note?: string;

  @ApiProperty({ type: [TypeGroupDto], example: CheckListExample })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TypeGroupDto)
  @IsOptional()
  @IsValidCheckList({ allowCheckListOnly: true })
  checkList?: TypeGroupDto[];
}
