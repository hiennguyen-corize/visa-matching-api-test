import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { FavoriteAgenciesService } from './favoriteAgencies.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { agencyErrorMessages } from 'src/agency/agency.error';
import { favoriteAgencyError } from './favoriteAgency.error';
import { GetFavoriteAgenciesResponseDto } from './dto/getFavoriteAgenciesResponse.dto';
import { GetFavoriteAgenciesRequestDto } from './dto/getFavoriteAgenciesRequest.dto';

@ApiTags('favorite-agencies')
@ApiBearerAuth()
@Controller('favorite-agencies')
@AuthenticatedRoles(UserRole.USER)
export class FavoriteAgenciesController {
  constructor(
    private readonly favoriteAgencyService: FavoriteAgenciesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get list of favorite agencies of the current user',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    type: GetFavoriteAgenciesResponseDto,
  })
  async getUserFavorites(
    @Req() req,
    @Query() query: GetFavoriteAgenciesRequestDto,
  ): Promise<GetFavoriteAgenciesResponseDto> {
    return this.favoriteAgencyService.getUserFavorites(req.user.id, query);
  }

  @Post(':agencyId')
  @ApiOperation({ summary: 'Add an agency to the favorite list' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiNotFoundResponse(agencyErrorMessages.AGENCY_NOT_FOUND)
  @ApiForbiddenResponse('Forbidden')
  addFavorite(
    @Param('agencyId', ParseIntPipe) agencyId: number,
    @Req() req,
  ): Promise<{ message: string }> {
    return this.favoriteAgencyService.addFavorite(req.user.id, agencyId);
  }

  @Delete(':agencyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove agency from favorite list' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Success',
  })
  @ApiNotFoundResponse(favoriteAgencyError.FAVORITE_NOT_FOUND)
  @ApiForbiddenResponse('Forbidden')
  async removeFavorite(
    @Req() req,
    @Param('agencyId', ParseIntPipe) agencyId: number,
  ): Promise<void> {
    await this.favoriteAgencyService.removeFavorite(req.user.id, agencyId);
  }
}
