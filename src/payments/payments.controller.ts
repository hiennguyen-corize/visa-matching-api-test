import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  HttpStatus,
  Headers,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateCheckoutLinkResponseDto } from './dto/CreateCheckoutLinkResponse.dto';
import { CreateCheckoutLinkRequestDto } from './dto/CreateCheckoutLinkRequest.dto';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { CreatePaymentRefundsDto } from './dto/CreatePaymentRefunds.dto';
import { TestingGuard } from 'src/auth/guards/testing.guard';

@Controller('payment')
@ApiTags('Payment')
export class PaymentController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @AuthenticatedRoles(UserRole.USER)
  @ApiOperation({
    summary: 'Create direct checkout link stripe',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    type: CreateCheckoutLinkResponseDto,
    description: 'Create direct checkout link stripe',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. Not authenticated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. Role not authorized.',
  })
  async createCheckout(
    @Req() req,
    @Body() body: CreateCheckoutLinkRequestDto,
  ): Promise<CreateCheckoutLinkResponseDto> {
    const url = await this.paymentsService.createCheckoutLink(body, req);
    return { url };
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Create webhooks for stripe' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid signature',
  })
  async handleStripeWebhooks(
    @Headers('stripe-signature') signature: string,
    @Req() req: Request,
  ) {
    return this.paymentsService.handleWebhook(signature, req);
  }

  @Post('refunds')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create refunds for stripe' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Refunds error',
  })
  async createRefunds(@Body() payload: CreatePaymentRefundsDto) {
    return this.paymentsService.createRefunds(payload);
  }

  @Post('auto-transfer-to-agency')
  @UseGuards(TestingGuard)
  @ApiOperation({
    summary:
      'Auto transfer to agency for completed consultations after configured days',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Auto transfer process completed',
  })
  async autoTransferToAgency() {
    return this.paymentsService.autoTransferToAgency();
  }
}
