import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, ValidateNested } from 'class-validator';
import { InfoProgressDto } from './infoProgress.dto';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';

export class CreateProgressRequestDto {
  @ApiProperty()
  visaApplication: VisaApplication;

  @ApiProperty({ type: InfoProgressDto })
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => InfoProgressDto)
  progress: InfoProgressDto;
}
