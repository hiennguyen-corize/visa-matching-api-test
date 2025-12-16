import { Controller, Get, HttpStatus, Query } from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Pagination } from 'nestjs-typeorm-paginate';
import { PaginateRequestDto } from 'src/common/dto/paginateRequest.dto';
import { GetAllConsultationRequestResponseDto } from 'src/consultationRequests/dto/getAllConsultationResponse.dto';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { ConsultationRequestsAdminService } from './consultationRequestAdmin.service';

@ApiTags('admin/consultation-requests')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/consultation-requests')
export class ConsultationRequestAdminController {
  constructor(
    private readonly consultationRequestsAdminService: ConsultationRequestsAdminService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all consultation requests' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all consultation requests',
    type: GetAllConsultationRequestResponseDto,
  })
  getAllConsultationRequests(
    @Query() query: PaginateRequestDto,
  ): Promise<Pagination<ConsultationRequest>> {
    return this.consultationRequestsAdminService.getAll(query);
  }
}
