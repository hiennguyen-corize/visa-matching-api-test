import { Controller, Get, HttpStatus, Query } from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Pagination } from 'nestjs-typeorm-paginate';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { PaymentServiceAdminService } from './paymentServiceAdmin.service';
import { PaymentService } from '../entities/paymentService.entity';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';

@ApiTags('admin/payment-services')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/payment-services')
export class PaymentServiceAdminController {
  constructor(
    private readonly paymentServiceAdminService: PaymentServiceAdminService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Admin get list of payment services' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Admin get list of payment services',
    type: Pagination<PaymentService>,
  })
  getAllConsultationRequests(
    @Query() payload: PaginateRequestDto,
  ): Promise<Pagination<PaymentService>> {
    return this.paymentServiceAdminService.findAll(payload);
  }
}
