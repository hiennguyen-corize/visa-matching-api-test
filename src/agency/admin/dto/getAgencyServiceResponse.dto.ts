import { ApiProperty } from '@nestjs/swagger';
import { MetaResponseDto } from 'src/common/dto/metaResponse.dto';

export class FileDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  originalName: string;

  @ApiProperty()
  url: string;

  @ApiProperty({ required: false })
  mimeType?: string;

  @ApiProperty()
  size: number;

  @ApiProperty()
  isPublic: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false })
  deletedAt?: Date;
}

class ServicesDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: () => FileDto, nullable: true })
  file?: FileDto;

  @ApiProperty({ type: 'object', nullable: true })
  requirement: object;

  @ApiProperty({ type: 'number', example: 100000 })
  price: number;

  @ApiProperty()
  isPublic: boolean;

  @ApiProperty()
  processing: string;

  @ApiProperty({ nullable: true })
  description?: string;

  @ApiProperty()
  prefectureId: number;

  @ApiProperty()
  visaTypeId: number;

  @ApiProperty({ example: 4.5, description: 'Average rating of the service' })
  rating: number;

  @ApiProperty({ example: 12, description: 'Total number of reviews' })
  totalReviews: number;
}

export class GetAgencyServicesResponseDto {
  @ApiProperty({ type: [ServicesDto] })
  items: ServicesDto[];

  @ApiProperty({ type: MetaResponseDto })
  meta: MetaResponseDto;
}
