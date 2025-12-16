import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AgencyService } from './agency.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetAllAgenciesDto } from './dto/getAllAgencies.dto';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { UpdateAgencyRequestDto } from './dto/updateAgencyRequest.dto';
import { agencyErrorMessages } from './agency.error';
import { RatingsService } from 'src/ratings/ratings.service';
import { GetAllRatingQueryDto } from './dto/getAgencyRatingsQuery.dto';
import { GetAgencyRatingResponseDto } from './dto/getAgencyRatingsResponse.dto';
import { GetReportOverviewDto } from './dto/getReportOverview.dto';
import { GetReportOverviewResponse } from './dto/getReportOverviewResponse.dto';
import { OptionalJwtAuthGuard } from 'src/auth/guards/optionalJwt.guard';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { GetServicesByAgencyIdDto } from './dto/getServicesByAgencyId.dto';
import { GetAgencyByIdResponseDto } from './dto/getAgencyByIdResponse.dto';
import { GetAccountConnectAgencyDto } from './dto/getAccountConnectAgency.dto';
import { GetCreateAccountConnectStripeDto } from './dto/getCreateAccountConnectStripe.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { GetAllSupporterDto } from './dto/getAllSuppoter.dto';

@ApiTags('Agencies')
@Controller({ path: 'agencies', version: '1' })
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly ratingsService: RatingsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get a list of agencies',
  })
  async findAll(@Query() options: GetAllAgenciesDto) {
    return this.agencyService.findAll(options);
  }

  @Get('/supporters')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Get all supporters of the agency',
    description:
      'Return a paginated list of supporters belonging to the authenticated agency. ' +
      'Supports pagination, searching, and sorting.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. User is not an agency.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Forbidden resource' },
      },
    },
  })
  async findAllSupporter(@Req() req, @Query() query: GetAllSupporterDto) {
    return this.agencyService.findAllSupporter(req.user.id, query);
  }

  @Get('report/overview')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Get report overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    isArray: true,
    type: GetReportOverviewResponse,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Forbidden resource' },
      },
    },
  })
  async reportOverview(
    @Query() options: GetReportOverviewDto,
    @Req() req,
  ): Promise<GetReportOverviewResponse[]> {
    return this.agencyService.reportOverview(options, req.user.id);
  }

  @Get('connect')
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Create link for connect stripe',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetAccountConnectAgencyDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. Role not authorized.',
  })
  async createConnectAccountStripe(
    @Req() req,
  ): Promise<GetAccountConnectAgencyDto> {
    return this.agencyService.connectAccountStripe(req.user.id);
  }

  @Get('create-account-connect')
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Create account connect for connect stripe',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetCreateAccountConnectStripeDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. Role not authorized.',
  })
  async createAccountConnectStripe(
    @Req() req,
  ): Promise<GetCreateAccountConnectStripeDto> {
    return this.agencyService.createAccountSession(req.user.id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get an agency by id',
  })
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiResponse({
    type: GetAgencyByIdResponseDto,
    description: 'Get an agency by id',
  })
  async getAgencyById(@Param('id', ParseIntPipe) id: number) {
    return this.agencyService.getAgencyById(id);
  }

  @Get('/:id/services')
  @ApiParam({ name: 'id', type: 'number', required: true })
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get services of agency' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetServicesByAgencyIdDto,
  })
  async findPublicServicesByAgencyId(
    @Param('id', ParseIntPipe) id: Service['id'],
  ): Promise<Service[]> {
    return this.agencyService.findPublicServicesByAgencyId(id);
  }

  @Put()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Update an agency',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Forbidden resource' },
        Code: { type: 'number', example: HttpStatus.FORBIDDEN },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
        Code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'The specified field already exists',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: agencyErrorMessages.BUSINESS_NUMBER_ALREADY_EXIST,
        },
        Code: { type: 'number', example: HttpStatus.CONFLICT },
      },
    },
  })
  update(
    @Req() req,
    @Body() payload: UpdateAgencyRequestDto,
  ): Promise<{ message: string }> {
    return this.agencyService.update(req.user.id, payload);
  }

  @Get(':id/ratings')
  @ApiOperation({ summary: 'Get all ratings of agency' })
  @ApiResponse({
    status: 200,
    description: 'List of ratings returned successfully',
    type: GetAgencyRatingResponseDto,
  })
  getAllRating(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: GetAllRatingQueryDto,
  ) {
    return this.ratingsService.getAllRatingByAgency(id, query);
  }
}
