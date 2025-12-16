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
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { VisaApplicationAdminService } from './visaApplicationsAdmin.service';
import { VisaApplication } from '../entities/visaApplication.entity';

@ApiTags('admin/visa-application')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/visa-application')
export class VisaApplicationAdminController {
  constructor(
    private readonly visaApplicationAdminService: VisaApplicationAdminService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all visa application' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all visa application',
    type: GetAllConsultationRequestResponseDto,
  })
  getAllVisaServices(
    @Query() query: PaginateRequestDto,
  ): Promise<Pagination<VisaApplication>> {
    return this.visaApplicationAdminService.getAllVisaApplications(query);
  }
}
