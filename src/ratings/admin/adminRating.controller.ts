import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';

import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { AdminRatingsService } from './adminRating.service';
import { GetAllRatingQueryDto } from './dto/getAllRatingRequest.dto';
import { GetAllRatingResponseDto } from './dto/getAllRatingResponse.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('admin/ratings')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/ratings')
export class AdminRatingsController {
  constructor(private readonly adminRatingsService: AdminRatingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all ratings' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all ratings',
    type: GetAllRatingResponseDto,
  })
  getAllRatings(@Query() query: GetAllRatingQueryDto) {
    return this.adminRatingsService.getAll(query);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve rating (make it public)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Rating approved',
  })
  async approveRating(@Param('id', ParseIntPipe) id: number) {
    return this.adminRatingsService.approveRating(id);
  }
}
