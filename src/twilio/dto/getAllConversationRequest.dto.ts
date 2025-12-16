import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';
import appConfig from 'src/config/app.config';
import { Transform } from 'class-transformer';

export class GetAllConversationRequestDto {
  @ApiProperty({ required: false, default: appConfig.apiLimitDefault })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Transform(({ value }) => parseInt(value))
  limit: number = appConfig.apiLimitDefault;

  @ApiProperty({ required: false, default: appConfig.apiPageDefault })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => parseInt(value))
  page: number = appConfig.apiPageDefault;
}
