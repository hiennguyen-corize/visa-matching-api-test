import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpStatus,
  Req,
  Get,
  Query,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { ComplaintsService } from './complaints.service';
import { CreateComplaintRequestDto } from './dto/createComplaintRequest.dto';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { complaintsErrorMessages } from './complaints.error';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { GetAllComplaintsRequestDto } from './dto/getAllComplaintsRequest.dto';
import { GetAllComplaintsResponseDto } from './dto/getAllComplaintsResponse.dto';
import { Complaint } from './entities/complaint.entity';
import { UpdateStatusComplaintRequestDto } from './dto/updateStatusComplaintRequest.dto';
import { CreateResponseComplaintRequestDto } from './dto/createResponseComplaintRequest.dto';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';

@ApiTags('Complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post()
  @AuthenticatedRoles(UserRole.USER)
  @ApiOperation({ summary: 'Send complaint to admin' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiNotFoundResponse(complaintsErrorMessages.ADMIN_NOT_FOUND)
  @ApiBadRequestResponse(complaintsErrorMessages.COMPLAINT_HAS_BEEN_EXISTED)
  async create(
    @Req() req,
    @Body() payload: CreateComplaintRequestDto,
  ): Promise<void> {
    return this.complaintsService.create(req, payload);
  }

  @Get()
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get list of complaints for admin',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  async findAll(
    @Query() query: GetAllComplaintsRequestDto,
  ): Promise<GetAllComplaintsResponseDto> {
    return this.complaintsService.findAll(query);
  }

  @Get(':id')
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiOperation({
    summary: 'Get detail of the complaint',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiNotFoundResponse(complaintsErrorMessages.COMPLAINT_NOT_FOUND)
  async findById(
    @Param('id', ParseIntPipe) id: Complaint['id'],
  ): Promise<Complaint> {
    return this.complaintsService.findById(id);
  }

  @Get('/consultation/:consultationId')
  @AuthenticatedRoles(UserRole.USER)
  @ApiParam({ name: 'consultationId', type: 'number', required: true })
  @ApiOperation({
    summary: 'Get detail of the complaint by consultationId',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiNotFoundResponse(complaintsErrorMessages.COMPLAINT_NOT_FOUND)
  async findByConsultationId(
    @Req() req,
    @Param('consultationId', ParseIntPipe)
    consultationId: ConsultationRequest['id'],
  ): Promise<Complaint> {
    return this.complaintsService.findByConsultationId(req, consultationId);
  }

  @AuthenticatedRoles(UserRole.ADMIN)
  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update status of the complaint',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully updated.',
  })
  @ApiNotFoundResponse(complaintsErrorMessages.COMPLAINT_NOT_FOUND)
  @ApiBadRequestResponse(complaintsErrorMessages.UPDATED_THE_SAME_STATUS)
  async updateStatus(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdateStatusComplaintRequestDto,
  ): Promise<void> {
    return this.complaintsService.updateStatus(req, id, payload);
  }

  @Post('/:id/send-response')
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Send response of complaint to user' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiNotFoundResponse(complaintsErrorMessages.COMPLAINT_NOT_FOUND)
  async sendResponseComplaint(
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: CreateResponseComplaintRequestDto,
  ): Promise<void> {
    return this.complaintsService.sendResponseComplaint(id, payload);
  }
}
