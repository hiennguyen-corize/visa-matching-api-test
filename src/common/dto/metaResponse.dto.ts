import { ApiProperty } from '@nestjs/swagger';

export class MetaResponseDto {
  @ApiProperty()
  currentPage: number;

  @ApiProperty()
  itemCount: number;

  @ApiProperty()
  itemsPerPage: number;

  @ApiProperty()
  totalItems?: number;

  @ApiProperty()
  totalPages?: number;
}
