import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { systemError } from 'src/system/system.error';

export class UpdateTransferDayRequestDto {
  @ApiProperty({
    example: '7',
    description: 'Number of days to auto transfer to agency (string)',
  })
  @IsString()
  @Matches(/^\d+$/, { message: systemError.DAYS_MUST_BE_NUMERIC_STRING })
  days: string;
}
