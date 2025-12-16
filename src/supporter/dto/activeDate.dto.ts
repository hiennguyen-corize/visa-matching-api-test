import { ApiProperty } from '@nestjs/swagger';

export class DateRangeDto {
  @ApiProperty()
  startDate: Date;

  @ApiProperty()
  endDate?: Date;

  @ApiProperty()
  timeCount?: number;
}

export class ActiveDateItemDto {
  @ApiProperty()
  month: string;

  @ApiProperty()
  dateRanges: DateRangeDto[];
}

export class ActiveDateDto {
  @ApiProperty()
  items: ActiveDateItemDto[];
}
