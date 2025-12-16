import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsString, ValidateNested } from 'class-validator';

class PriceRangeDto {
  @ApiProperty()
  @IsString()
  label: string;

  @ApiProperty()
  @IsString()
  priceRange: string;
}

export class InfoDetail {
  @ApiProperty({ type: [PriceRangeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PriceRangeDto)
  priceRange: PriceRangeDto[];

  @ApiProperty()
  @IsString()
  introduce: string;

  @ApiProperty()
  @IsArray()
  @IsString({ each: true })
  includedService: string[];
}
