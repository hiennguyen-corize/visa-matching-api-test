import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { VisaService } from './visaService.service';
import { GetAllVisaServiceResponseDto } from './dto/getAllVisaServiceResponse.dto';
import { GetAllVisaServiceRequestDto } from './dto/getAllVisaServiceRequest.dto';
import { CreateVisaServiceRequestDto } from './dto/createVisaServiceRequest.dto';
import { visaServiceError } from './visaService.error';
import { OptionalJwtAuthGuard } from 'src/auth/guards/optionalJwt.guard';
import { Pagination } from 'nestjs-typeorm-paginate';
import { Service } from './entities/visaService.entity';
import { successMessage } from 'src/utils/common';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { UpdateVisaServiceRequestDto } from './dto/updateVisaServiceRequest.dto';
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { GetServiceByIdResponseDto } from './dto/getVisaServiceByIdResponse.dto';

@ApiTags('Services')
@ApiBearerAuth()
@Controller({
  path: 'services',
  version: '1',
})
export class VisaServiceController {
  constructor(private readonly visaService: VisaService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get all service' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetAllVisaServiceResponseDto,
  })
  findAll(
    @Req() req,
    @Query() payload: GetAllVisaServiceRequestDto,
  ): Promise<Pagination<Service>> {
    return this.visaService.findAll(req.user, payload);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'number', required: true })
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get details of visa service' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetServiceByIdResponseDto,
  })
  async findOne(
    @Req() req,
    @Param('id', ParseIntPipe) id: Service['id'],
  ): Promise<Service> {
    return await this.visaService.findById(req, id);
  }

  @Post()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({ summary: 'Create a service' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: successMessage.message,
        },
      },
    },
  })
  @ApiNotFoundResponse(visaServiceError.PREFECTURE_NOT_FOUND)
  create(
    @Req() req,
    @Body() payload: CreateVisaServiceRequestDto,
  ): Promise<{ message: string }> {
    return this.visaService.create(req.user.id, payload);
  }

  @Put(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'success',
  })
  @ApiNotFoundResponse(visaServiceError.PREFECTURE_NOT_FOUND)
  @ApiForbiddenResponse(visaServiceError.YOU_DO_NOT_HAVE_PERMISSION)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Req() req,
    @Body() payload: UpdateVisaServiceRequestDto,
  ): Promise<void> {
    return this.visaService.update(id, payload, req.user.id);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a service by id' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Success',
  })
  @ApiNotFoundResponse(visaServiceError.VISA_SERVICE_NOT_FOUND)
  @ApiForbiddenResponse(visaServiceError.YOU_DO_NOT_HAVE_PERMISSION)
  delete(@Param('id', ParseIntPipe) id: number, @Req() req): Promise<void> {
    return this.visaService.delete(id, req);
  }
}
