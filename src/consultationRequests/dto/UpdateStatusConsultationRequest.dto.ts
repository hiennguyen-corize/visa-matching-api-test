import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ConsultationRequestStatus } from '../types/consultationRequest.type';

export class UpdateStatusConsultationRequestDto {
  @ApiProperty()
  @IsEnum(ConsultationRequestStatus)
  status: ConsultationRequestStatus;
}
