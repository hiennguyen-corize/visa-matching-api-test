import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';

export class GetStripeTransfersRequestDto extends PaginateRequestDto {
  @ApiPropertyOptional({
    description:
      'The ID of the last payment_intent from the previous page, used for cursor-based pagination. Stripe will return the next items after this ID.',
    example: 'pi_3RaIPFGdarUUgPQm0CWZ8K4w',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  startingAfter?: string;
}
