import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RatingsService } from './ratings.service';
import { CreateRatingRequestDto } from './dto/createRatingRequest.dto';
import { Rating } from './entities/rating.entity';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { ratingError } from './rating.error';
import { GetAllRatingQueryDto } from 'src/agency/dto/getAgencyRatingsQuery.dto';
import { GetAllRatingResponseDto } from './dto/getAllRatingResponse.dto';
import { UpdateRatingRequestDto } from './dto/updateRatingRequest.dto';

@ApiTags('Ratings')
@Controller('ratings')
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a rating for an agency' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Rating successfully submitted',
    type: Rating,
  })
  @ApiNotFoundResponse(ratingError.AGENCY_NOT_FOUND)
  @ApiBadRequestResponse(ratingError.YOU_ALREADY_RATED_THIS_AGENCY)
  async createRating(
    @Req() req,
    @Body() payload: CreateRatingRequestDto,
  ): Promise<Rating> {
    return this.ratingsService.create(req.user.id, payload);
  }

  @Get()
  @ApiOperation({ summary: 'Get all ratings of agency' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List all ratings successfully',
    type: GetAllRatingResponseDto,
  })
  getAllRating(@Query() query: GetAllRatingQueryDto) {
    return this.ratingsService.getAllRating(query);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a rating for an agency' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Rating successfully updated',
    type: Rating,
  })
  @ApiNotFoundResponse(ratingError.AGENCY_NOT_FOUND)
  async updateRating(
    @Req() req,
    @Body() payload: UpdateRatingRequestDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ratingsService.updateRating(req.user.id, id, payload);
  }
}
