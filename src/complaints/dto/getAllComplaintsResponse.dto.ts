import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';
import { Complaint } from '../entities/complaint.entity';

export class GetAllComplaintsResponseDto {
  @ApiProperty({ type: [Complaint] })
  items: Complaint[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
