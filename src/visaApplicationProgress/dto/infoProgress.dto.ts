import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsEnum, IsString } from 'class-validator';
import { VisaApplicationStatus } from 'src/visaApplications/types/visaApplication.type';

export class InfoProgressDto {
  @ApiProperty()
  @IsEnum(VisaApplicationStatus)
  status: VisaApplicationStatus;

  @ApiProperty()
  @IsString()
  note: string;

  @ApiProperty()
  @IsDate()
  timestamp: Date;
}
