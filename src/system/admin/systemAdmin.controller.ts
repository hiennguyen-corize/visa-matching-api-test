import { Body, Controller, Get, HttpStatus, Patch, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { System } from '../entities/system.entity';
import { SystemAdminService } from './systemAdmin.service';
import { CreateSystemRequestDto } from 'src/system/dto/createSystemRequest.dto';
import { UpdateTransferDayRequestDto } from 'src/system/dto/updateSettingRequest.dto';

@ApiTags('admin/system')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/system')
export class SystemAdminController {
  constructor(private readonly systemAdminService: SystemAdminService) {}

  @Get()
  @ApiOperation({ summary: 'Get system' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get system',
    isArray: true,
    type: System,
  })
  getSystem(): Promise<System[]> {
    return this.systemAdminService.getSystem();
  }

  @Put('update')
  @ApiOperation({ summary: 'Update system' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Update system',
    type: CreateSystemRequestDto,
  })
  updateSystem(@Body() payload: CreateSystemRequestDto): Promise<void> {
    return this.systemAdminService.updateSystem(payload);
  }

  @Patch('/settings/auto-transfer-days')
  @ApiOperation({ summary: 'Configure auto-transfer days for Agency' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully updated auto-transfer days',
    type: System,
  })
  async updateAutoTransferDays(
    @Body() payload: UpdateTransferDayRequestDto,
  ): Promise<System> {
    return this.systemAdminService.updateAutoTransferDays(payload);
  }
}
