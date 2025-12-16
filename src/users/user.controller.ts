import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './user.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { UpdateUserRequestDto } from './dto/updateUserRequest.dto';
import { GetAllRatingQueryDto } from 'src/agency/dto/getAgencyRatingsQuery.dto';
import { RatingsService } from 'src/ratings/ratings.service';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from './types/user.type';
import { GetUserRatingResponseDto } from './dto/getUserRatingsResponse.dto';

@ApiTags('users')
@Controller({
  path: 'users',
  version: '1',
})
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@AuthenticatedRoles(UserRole.USER)
export class UserController {
  constructor(
    private readonly usersService: UsersService,
    private readonly ratingsService: RatingsService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Update user information' })
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiBody({ type: UpdateUserRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Update user information successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User Not Found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async updateUser(
    @Param('id') id: number,
    @Req() req,
    @Body() payload: UpdateUserRequestDto,
  ) {
    return this.usersService.update(id, req, payload);
  }

  @Get('ratings')
  @ApiOperation({ summary: 'Get all ratings submitted by a user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of ratings from user',
    type: GetUserRatingResponseDto,
  })
  async getAllRatingsByUser(@Req() req, @Query() query: GetAllRatingQueryDto) {
    return this.ratingsService.getAllRatingByUser(req.user.id, query);
  }
}
