import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VisaApplicationStatus } from '../types/visaApplication.type';
import { InfoApplicationCommentRequestDto } from './infoApplicationCommentRequest.dto';

export class UpdateStatusVisaApplicationRequestDto {
  @ApiProperty()
  @IsEnum(VisaApplicationStatus)
  newStatus: VisaApplicationStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note: string;

  @ApiProperty({ required: false })
  @IsOptional()
  infoApplicationComment?: InfoApplicationCommentRequestDto;
}
