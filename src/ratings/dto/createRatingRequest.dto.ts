import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min, Max, IsOptional } from 'class-validator';

export class CreateRatingRequestDto {
  @ApiProperty({ example: 5, description: 'Rating from 1 to 5' })
  @IsInt()
  @Min(1)
  @Max(5)
  star: number;

  @ApiProperty({ example: 'Great service', required: false })
  @IsOptional()
  comment?: string;

  @ApiProperty({ example: 3, description: 'Agency ID to be rated' })
  @IsInt()
  agencyId: number;

  @ApiProperty({
    example: 10,
    description: 'ConsultationRequest ID',
  })
  @IsInt()
  consultationRequestId: number;
}
