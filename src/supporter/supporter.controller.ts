import { Controller, Get, Param, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import { HttpCode, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { CreateSupporterRequestDto } from './dto/createSupporterRequest.dto';
import { SupporterService } from './supporter.service';
import { Supporter } from './entities/supporter.entity';
import { supporterErrorMessages } from './supporter.error';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Body } from '@nestjs/common';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { UpdateSupporterRequestDto } from './dto/updateSupporterRequest.dto';

@ApiTags('Supporter')
@Controller('supporter')
export class SupporterController {
  constructor(private readonly supporterService: SupporterService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new supporter' })
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Supporter successfully created',
    type: Supporter,
  })
  @ApiBadRequestResponse(
    supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
  )
  async createSupporter(
    @Req() req,
    @Body() payload: CreateSupporterRequestDto,
  ) {
    return this.supporterService.createSupporter(req.user.id, payload);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a supporter by ID' })
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Supporter successfully retrieved',
    type: Supporter,
  })
  @ApiBadRequestResponse(supporterErrorMessages.SUPPORTER_NOT_FOUND)
  async getSupporterById(@Param('id') id: number) {
    return this.supporterService.getSupporterById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a supporter' })
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    description: 'Supporter ID',
    required: true,
    type: Number,
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Supporter successfully updated',
    type: Supporter,
  })
  @ApiBadRequestResponse(
    supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
  )
  @ApiNotFoundResponse(supporterErrorMessages.SUPPORTER_NOT_FOUND)
  async updateSupporter(
    @Req() req,
    @Body() payload: UpdateSupporterRequestDto,
    @Param('id') id: number,
  ) {
    return this.supporterService.updateSupporter(req.user.id, id, payload);
  }
}
