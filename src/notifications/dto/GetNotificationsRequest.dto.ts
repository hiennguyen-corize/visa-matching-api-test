import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';
import appConfig from 'src/config/app.config';

export class GetNotificationsRequestDto {
  @ApiProperty({ required: false, default: appConfig.apiLimitDefault })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Transform(({ value }) => parseInt(value))
  limit: number = appConfig.apiLimitDefault;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  afterLastNotiId?: number;
}
