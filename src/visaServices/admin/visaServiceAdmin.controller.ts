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
import { VisaServiceAdminService } from './visaServiceAdmin.service';
import { Service } from '../entities/visaService.entity';

@ApiTags('admin/services')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/services')
export class VisaServiceAdminController {
  constructor(
    private readonly visaServiceAdminService: VisaServiceAdminService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all services' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all services',
    type: GetAllConsultationRequestResponseDto,
  })
  getAllVisaServices(
    @Query() query: PaginateRequestDto,
  ): Promise<Pagination<Service>> {
    return this.visaServiceAdminService.getAllServices(query);
  }
}
