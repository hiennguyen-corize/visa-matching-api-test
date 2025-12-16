import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetStripeIntentsRequestDto } from '../dto/GetStripeIntentsRequest.dto';
import { AdminStripeService } from './adminStripe.service';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';

@ApiTags('admin/stripe')
@ApiBearerAuth()
@Controller('admin/stripe')
@AuthenticatedRoles(UserRole.ADMIN)
export class AdminStripeController {
  constructor(private readonly adminStripeService: AdminStripeService) {}

  @Get('payment-intents')
  @ApiOperation({ summary: 'Admin get all Stripe payment intents' })
  async getAllPaymentIntents(@Query() query: GetStripeIntentsRequestDto) {
    return this.adminStripeService.getAllPaymentIntents(query);
  }
}
