import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  HttpStatus,
  Req,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { StripeCustomerService } from './stripeCustomer.service';
import { CreateStripeCustomerDto } from './dto/CreateStripeCustomersRequest.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { GetStripeTransfersRequestDto } from './dto/GetTransfersRequest.dto';
import { GetStripeIntentsRequestDto } from './dto/GetStripeIntentsRequest.dto';

@ApiTags('StripeCustomer')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stripe-customer')
export class StripeCustomerController {
  constructor(private readonly stripeCustomerService: StripeCustomerService) {}

  @Post()
  @ApiOperation({ summary: 'Create or get Stripe customer' })
  @AuthenticatedRoles(UserRole.USER)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Stripe customer created or fetched successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. Role not authorized.',
  })
  createOrGet(@Body() dto: CreateStripeCustomerDto) {
    return this.stripeCustomerService.findOrCreateCustomer(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all Stripe customers' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'List of all Stripe customers',
  })
  findAll() {
    return this.stripeCustomerService.findAll();
  }

  @Get('me/payment-intents')
  @ApiOperation({
    summary: 'Get payment intents of logged-in customer with a specific agency',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of payment intents fetched successfully from Stripe',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  async getPaymentIntents(
    @Req() req,
    @Query() query: GetStripeIntentsRequestDto,
  ) {
    return this.stripeCustomerService.getPaymentIntentsForCustomerWithAgency(
      req.user.id,
      query,
    );
  }

  @Get('me/transfers')
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({
    summary: 'Get transfers history of logged-in agency from Stripe',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of transfers fetched successfully from Stripe',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  async getTransfersOfLoggedInAgency(
    @Req() req,
    @Query() query: GetStripeTransfersRequestDto,
  ) {
    return this.stripeCustomerService.getTransfersForLoggedInAgency(
      req.user.id,
      query,
    );
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get Stripe customer by user ID' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Stripe customer by user ID',
  })
  findOne(@Param('userId', ParseIntPipe) userId: number) {
    return this.stripeCustomerService.findOneByUserId(userId);
  }
}
