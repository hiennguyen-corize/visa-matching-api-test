import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseIntPipe,
  Put,
  Query,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { GetUserAdminRequestDto } from './dto/getUserAdminRequest.dto';
import { GetAllUserAdminResponseDto } from './dto/getUserAdminResponse.dto';
import { AdminUsersService } from './userAdmin.service';

@ApiTags('admin/users')
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all users',
    type: GetAllUserAdminResponseDto,
  })
  getAllUsers(@Query() query: GetUserAdminRequestDto) {
    return this.adminUsersService.findAll(query);
  }

  @Put(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Deactivate user',
  })
  deactivateUser(@Param('id', ParseIntPipe) id: number) {
    return this.adminUsersService.deactivateUser(id);
  }
}
