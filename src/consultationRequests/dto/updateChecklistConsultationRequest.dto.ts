import { ApiProperty } from '@nestjs/swagger';
import { TypeGroupDto } from './CreateConsultationRequest.dto';
import { IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { IsValidCheckList } from 'src/utils/validatorVisaType';
import { CheckListExample } from '../consultationRequest.mock';

export class UpdateConsultationRequestDto {
  @ApiProperty({ type: [TypeGroupDto], example: CheckListExample })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TypeGroupDto)
  @IsOptional()
  @IsValidCheckList({ allowCheckListOnly: true })
  checkList?: TypeGroupDto[];
}
