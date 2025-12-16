import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateSupporterRequestDto {
  @ApiProperty({
    description: 'Array of consultation request IDs to assign to supporter',
    required: true,
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @IsNotEmpty()
  @IsInt({ each: true })
  @Type(() => Number)
  consultationRequestIds: number[];
}
