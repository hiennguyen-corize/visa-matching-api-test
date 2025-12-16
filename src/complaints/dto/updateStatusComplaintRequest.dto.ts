import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ComplaintStatus } from '../types/complaint.type';

export class UpdateStatusComplaintRequestDto {
  @ApiProperty()
  @IsEnum(ComplaintStatus)
  status: ComplaintStatus;
}
