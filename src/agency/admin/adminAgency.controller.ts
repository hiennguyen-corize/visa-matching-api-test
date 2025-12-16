import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Query,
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
import { GetAgencyServicesQueryDto } from './dto/getAgencyServiceQuery.dto';
import { AdminAgencyService } from './adminAgency.service';
import { GetAgencyServicesResponseDto } from './dto/getAgencyServiceResponse.dto';

@ApiTags('admin/agencies')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/agencies')
export class AdminAgencyController {
  constructor(private readonly adminAgencyService: AdminAgencyService) {}

  @Get(':id/services')
  @ApiResponse({
    status: HttpStatus.OK,
    type: GetAgencyServicesResponseDto,
  })
  getAgencyServices(
    @Param('id', ParseIntPipe) agencyId: number,
    @Query() queries: GetAgencyServicesQueryDto,
  ) {
    return this.adminAgencyService.getAgencyServices(agencyId, queries);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Approve agency account' })
  @ApiParam({ name: 'id', type: Number, description: 'Agency ID' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Agency approved successfully',
  })
  async approveAgency(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.adminAgencyService.approveAgency(id);
  }
}
