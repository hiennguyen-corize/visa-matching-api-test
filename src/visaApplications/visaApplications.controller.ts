import {
  Controller,
  Post,
  Body,
  Req,
  HttpStatus,
  Get,
  Query,
  Param,
  ParseIntPipe,
  Patch,
  Delete,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { CreateVisaApplicationRequestDto } from './dto/createVisaApplicationRequest.dto';
import { VisaApplicationsService } from './visaApplications.service';
import { VisaApplication } from './entities/visaApplication.entity';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { visaApplicationError } from './visaApplication.error';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { GetAllVisaApplicationResponseDto } from './dto/getAllVisaApplicationResponse.dto';
import { GetAllVisaApplicationRequest } from './dto/getAllVisaApplicationRequest.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { UpdateStatusVisaApplicationRequestDto } from './dto/updateStatusVisaApplicationRequest.dto';
import { GetVisaApplicationByIdResponseDto } from './dto/getVisaApplicationByIdResponse.dto';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';
import { VisaAttachmentFileService } from 'src/visaAttachmentFile/visaAttachmentFile.service';
import { VisaApplicationProgress } from 'src/visaApplicationProgress/entities/visaApplicationProgress.entity';
import { CreateVisaAttachmentFileRequestDto } from 'src/visaAttachmentFile/dto/CreateVisaAttachmentFileRequest.dto';
import { UpdateVisaApplicationDto } from './dto/updateVisaApplicationRequest.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { InfoApplicationCommentRequestDto } from './dto/infoApplicationCommentRequest.dto';

@ApiTags('Visa applications')
@ApiBearerAuth()
@Controller({
  path: 'visa-applications',
  version: '1',
})
export class VisaApplicationsController {
  constructor(
    private readonly visaService: VisaApplicationsService,
    private readonly visaAttachmentService: VisaAttachmentFileService,
  ) {}

  @Post()
  @AuthenticatedRoles(UserRole.USER)
  @ApiOperation({ summary: 'Create visa application' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
    type: VisaApplication,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Not found',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: visaApplicationError.SERVICE_NOT_FOUND,
        },
        status: { type: 'number', example: HttpStatus.NOT_FOUND },
      },
    },
  })
  createVisaApplication(
    @Body() payload: CreateVisaApplicationRequestDto,
    @Req() req,
  ): Promise<VisaApplication> {
    return this.visaService.create(req.user.id, payload);
  }

  @Post('/upload')
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @ApiOperation({ summary: 'Upload visa document' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Not found',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: visaApplicationError.VISA_APPLICATION_NOT_FOUND,
        },
        status: { type: 'number', example: HttpStatus.NOT_FOUND },
      },
    },
  })
  uploadDocument(
    @Req() req,
    @Body() payload: CreateVisaAttachmentFileRequestDto,
  ): Promise<{ message: string }> {
    return this.visaService.createVisaApplicationFile(payload, req.user);
  }

  @Get()
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @ApiOperation({ summary: 'Get list visa application' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetAllVisaApplicationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'FORBIDDEN',
        },
        status: { type: 'number', example: HttpStatus.FORBIDDEN },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'UNAUTHORIZED',
        },
        status: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  findAll(
    @Req() req,
    @Query() queries: GetAllVisaApplicationRequest,
  ): Promise<Pagination<VisaApplication>> {
    return this.visaService.findAll(req.user.id, queries);
  }

  @Get(':id/progress')
  @AuthenticatedRoles(UserRole.USER, UserRole.AGENCY, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get visa application progress by visa application id',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    isArray: true,
    type: VisaApplicationProgress,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'UNAUTHORIZED',
        },
        status: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: visaApplicationError.VISA_APPLICATION_PROGRESS_NOT_FOUND,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: visaApplicationError.INVALID_VISA_APPLICATION,
  })
  async findById(@Param('id') id: number, @Req() req) {
    return this.visaService.findVisaApplicationProgressById(req.user.id, id);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiOperation({
    summary: 'Update status of visa application',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Successfully updated.',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Bad Request. Validation failed.',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: visaApplicationError.VISA_APPLICATION_STATUS_INVALID,
        },
        code: { type: 'number', example: HttpStatus.FORBIDDEN },
      },
    },
  })
  async updateStatus(
    @Req() req,
    @Param('id', ParseIntPipe) id: VisaApplication['id'],
    @Body() payload: UpdateStatusVisaApplicationRequestDto,
  ): Promise<{ message: string }> {
    return this.visaService.updateStatus(req.user, id, payload);
  }

  @Patch(':id')
  @AuthenticatedRoles(UserRole.USER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Update visa application' })
  async updateVisaApplication(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdateVisaApplicationDto,
  ): Promise<void> {
    await this.visaService.update(req.user, id, payload);
  }

  @Get(':id/documents')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get list of documents attached to a visa application',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Visa application not found',
  })
  async getVisaApplicationDocuments(
    @Req() req,
    @Param('id', ParseIntPipe) visaApplicationId: number,
  ) {
    return this.visaService.getDocuments(req.user.id, visaApplicationId);
  }

  @AuthenticatedRoles(UserRole.USER, UserRole.AGENCY)
  @Get(':visaApplicationId/documents/:documentId/download')
  @ApiOperation({
    summary: 'Download visa application document with signed URL',
  })
  @ApiParam({ name: 'visaApplicationId', type: 'number' })
  @ApiParam({ name: 'documentId', type: 'number' })
  async downloadVisaApplicationDocument(
    @Param('visaApplicationId', ParseIntPipe) visaApplicationId: number,
    @Param('documentId', ParseIntPipe) documentId: number,
    @Req() req,
  ) {
    return this.visaService.downloadDocument(
      req.user.id,
      visaApplicationId,
      documentId,
    );
  }

  @Get(':id')
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get visa application by id' })
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetVisaApplicationByIdResponseDto,
  })
  @ApiNotFoundResponse(visaApplicationError.VISA_APPLICATION_NOT_FOUND)
  async getVisaApplicationById(
    @Param('id', ParseIntPipe) id: number,
    @Req() req,
  ): Promise<GetVisaApplicationByIdResponseDto> {
    return this.visaService.findById(id, req.user.id);
  }

  @Delete(':id/visa-attachment-files/:visaAttachmentFileId')
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @ApiOperation({ summary: 'Delete visa application attachment file' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiParam({ name: 'visaAttachmentFileId', type: 'number', required: true })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Attachment file deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: visaApplicationError.INVALID_VISA_APPLICATION,
  })
  async deleteAttachmentFile(
    @Param('id', ParseIntPipe) visaApplicationId: number,
    @Param('visaAttachmentFileId', ParseIntPipe) visaAttachmentFileId: number,
    @Req() req,
  ) {
    return this.visaService.deleteAttachmentFile(
      req.user,
      visaApplicationId,
      visaAttachmentFileId,
    );
  }

  @AuthenticatedRoles(UserRole.AGENCY)
  @Patch(':id/comment')
  @ApiOperation({ summary: 'Create comment for info_application' })
  @ApiParam({ name: 'id', type: 'number', required: true })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiBadRequestResponse(visaApplicationError.INVALID_VISA_APPLICATION)
  async createCommentInfoApplication(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: InfoApplicationCommentRequestDto,
  ): Promise<void> {
    return this.visaService.createCommentInfoApplication(req.user, id, payload);
  }
}
