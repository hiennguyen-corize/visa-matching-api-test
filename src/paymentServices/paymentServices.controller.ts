import {
  Body,
  Controller,
  Delete,
  Get,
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
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { CreatePaymentServiceRequestDto } from './dto/createPaymentServiceRequest.dto';
import { CreatePaymentServiceResponseDto } from './dto/createPaymentServiceResponse.dto';
import { paymentServicesErrorMessages } from './paymentServices.error';
import { PaymentServices } from './paymentServices.service';
import { PaymentService } from './entities/paymentService.entity';
import { GetConsultationRequestDto } from './dto/getConsultationRequest.dto';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiUnauthorizeResponse,
} from 'src/common/swagger/swagger.decorator';
import { UpdatePaymentServiceRequestDto } from './dto/updatePaymentService.dto';
import { TestingGuard } from 'src/auth/guards/testing.guard';
import { GetPaymentServicesDueDayResponseDto } from './dto/getPaymentServicesDueDayResponse.dto';
import { UpdatePaymentServiceStatusRequestDto } from './dto/updatePaymentServiceStatus.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { PriceBreakdown } from './types/paymentService.type';
import { GetPriceBreakdownRequestDto } from './dto/getPriceBreakdownRequest';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';

@ApiTags('Payment Services')
@Controller('payment-services')
export class PaymentServicesController {
  constructor(private readonly paymentServices: PaymentServices) {}

  @Get()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.USER, UserRole.AGENCY)
  @ApiOperation({
    summary: 'Get list payment services',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get list payment services',
  })
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  async findAll(
    @Req() req,
    @Query() payload: PaginateRequestDto,
  ): Promise<Pagination<PaymentService>> {
    return this.paymentServices.getListPaymentServices(req.user.id, payload);
  }

  @Get('consultation/:id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.USER, UserRole.AGENCY)
  @ApiOperation({
    summary: 'Get list consultation services',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get list consultation services',
    type: CreatePaymentServiceResponseDto,
  })
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  async getListConsultationServices(
    @Req() req,
    @Param('id', ParseIntPipe) consultationId: number,
    @Query() query: GetConsultationRequestDto,
  ): Promise<CreatePaymentServiceResponseDto> {
    return this.paymentServices.getListConsultationServices(
      req,
      consultationId,
      query.includeServiceIds,
    );
  }

  @Post()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Create payment services',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Agency add service to consultation request',
    type: CreatePaymentServiceResponseDto,
  })
  @ApiBadRequestResponse(
    paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
  )
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  @ApiForbiddenResponse('Forbidden. Role not authorized.')
  async create(
    @Req() req,
    @Body() payload: CreatePaymentServiceRequestDto,
  ): Promise<CreatePaymentServiceResponseDto> {
    return await this.paymentServices.create(req, payload);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Remove payment service',
  })
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Agency remove service from consultation request',
    type: CreatePaymentServiceResponseDto,
  })
  @ApiBadRequestResponse(
    paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
  )
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  @ApiForbiddenResponse('Forbidden. Role not authorized.')
  async removePaymentService(
    @Req() req,
    @Param('id', ParseIntPipe) id: PaymentService['id'],
  ): Promise<CreatePaymentServiceResponseDto> {
    return await this.paymentServices.removePaymentService(req, id);
  }

  @Put(':id/status')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.USER)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'success',
  })
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  @ApiForbiddenResponse('Forbidden. Role not authorized.')
  async updateStatus(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdatePaymentServiceStatusRequestDto,
  ) {
    return this.paymentServices.updateStatus(req, id, payload);
  }

  @Put(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'success',
  })
  @ApiBadRequestResponse(paymentServicesErrorMessages.USER_HAS_MADE_PAYMENT)
  update(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdatePaymentServiceRequestDto,
  ): Promise<CreatePaymentServiceResponseDto> {
    return this.paymentServices.update(req, id, payload);
  }

  @Post('/send-mail-remind')
  @UseGuards(TestingGuard)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'success',
  })
  @ApiBadRequestResponse(
    paymentServicesErrorMessages.PAYMENT_SERVICE_DUE_DATE_NOT_FOUND,
  )
  sendMailRemindPaymentService(): Promise<
    GetPaymentServicesDueDayResponseDto[]
  > {
    return this.paymentServices.sendMailRemindPaymentService();
  }

  @Get('price-breakdown')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a price breakdown' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Get a price breakdown' })
  async getPriceBreakdown(
    @Query() payload: GetPriceBreakdownRequestDto,
  ): Promise<PriceBreakdown> {
    return this.paymentServices.getPriceBreakdown(payload);
  }
}
