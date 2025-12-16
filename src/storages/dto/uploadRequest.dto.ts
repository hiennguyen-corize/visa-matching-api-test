import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';

const optionalBooleanMapper = new Map([
  ['true', true],
  ['false', false],
]);

export class UploadRequestDto {
  @ApiProperty()
  @Transform(({ value }) => optionalBooleanMapper.get(value))
  @IsBoolean()
  isPublic: boolean;
}
