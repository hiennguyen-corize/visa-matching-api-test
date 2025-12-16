import {
  Body,
  Controller,
  Get,
  Query,
  HttpStatus,
  Post,
  Req,
  Request,
  UseGuards,
  Param,
  Patch,
  ParseIntPipe,
} from '@nestjs/common';
import { ConsultationRequestsService } from './consultationRequests.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { CreateConsultationRequestDto } from './dto/CreateConsultationRequest.dto';
import { consultationRequestsErrorMessages } from './consultationRequests.error';
import { GetAllConsultationRequestResponseDto } from './dto/getAllConsultationResponse.dto';
import { GetAllConsultationRequestDto } from './dto/getAllConsultationRequest.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { UpdateStatusConsultationRequestDto } from './dto/UpdateStatusConsultationRequest.dto';
import { ConsultationRequest } from './entities/consultationRequest.entity';
import { GetCookie } from 'src/decorators/getCookie.decorator';
import { LANGUAGE_COOKIE_NAME } from 'src/utils/constants';
import { UpdateConsultationRequestDto } from './dto/updateChecklistConsultationRequest.dto';

@ApiTags('Consultation Requests')
@Controller('consultation-requests')
export class ConsultationRequestsController {
  constructor(
    private readonly consultationRequestsService: ConsultationRequestsService,
  ) {}

  @Get()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @ApiOperation({
    summary: 'Get list of consultation requests for agency or user',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetAllConsultationRequestResponseDto,
  })
  async findAll(
    @Req() req,
    @Query() query: GetAllConsultationRequestDto,
  ): Promise<GetAllConsultationRequestResponseDto> {
    return this.consultationRequestsService.findAll(req.user.id, query);
  }

  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.USER)
  @Post()
  @ApiOperation({
    summary: 'Create request form from user',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User sent a new consultation request',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'SUCCESS',
        },
        code: { type: 'number', example: HttpStatus.CREATED },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Bad Request. Validation failed.',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example:
            consultationRequestsErrorMessages.PENDING_OR_ACCEPTED_REQUEST,
        },
        code: { type: 'number', example: HttpStatus.BAD_REQUEST },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized. User not authenticated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden. User role not authorized.',
  })
  async create(
    @Req() req,
    @Body() payload: CreateConsultationRequestDto,
    @GetCookie(LANGUAGE_COOKIE_NAME) lang: string,
  ): Promise<{ message: string }> {
    return this.consultationRequestsService.create(req, payload, lang);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update status of form request',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully updated.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Fobbiden',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
        },
        code: { type: 'number', example: HttpStatus.FORBIDDEN },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Bad Request. Validation failed.',
  })
  async updateStatus(
    @Request() req,
    @Param('id') id: number,
    @Body() payload: UpdateStatusConsultationRequestDto,
  ): Promise<{ message: string }> {
    return this.consultationRequestsService.updateStatus(req, id, payload);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiOperation({
    summary: 'Get detail of consultation requests',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  async findById(
    @Req() req,
    @Param('id', ParseIntPipe) id: ConsultationRequest['id'],
  ): Promise<ConsultationRequest> {
    return this.consultationRequestsService.findById(req, id);
  }

  @Patch(':id/checklist')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update consultation requests',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  async updateChecklist(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateConsultationRequestDto,
    @Req() req,
  ) {
    return this.consultationRequestsService.updateChecklist(id, dto, req.user);
  }
}
