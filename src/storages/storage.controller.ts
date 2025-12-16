import {
  Controller,
  HttpStatus,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';

import { StorageService } from './storage.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ValidateFilePipe } from './pipes/validateFile.pipe';
import { File } from './entities/file.entity';
import { UploadRequestDto } from './dto/uploadRequest.dto';
import { UploadResponseDto } from './dto/uploadResponse.dto';
import { storageErrorMessages } from './storage.error';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { ValidateFilesPipe } from './pipes/validateFiles.pipe';
import { ThrottlerGuard } from '@nestjs/throttler';

@ApiTags('storage')
@ApiBearerAuth()
@Controller({
  path: 'storage',
  version: '1',
})
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseGuards(ThrottlerGuard)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Upload file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File to upload',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    type: UploadResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Unauthorized',
        },
        code: {
          type: 'number',
          example: HttpStatus.UNAUTHORIZED,
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Bad request',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: storageErrorMessages.FILE_IS_NOT_ALLOWED,
        },
        code: {
          type: 'number',
          example: HttpStatus.BAD_REQUEST,
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(
    @Query() query: UploadRequestDto,
    @UploadedFile(new ValidateFilePipe()) file: Express.Multer.File,
  ): Promise<File> {
    return this.storageService.upload(file, query.isPublic);
  }

  @Post('upload-files')
  @UseGuards(ThrottlerGuard)
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Upload files' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'File to upload',
        },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('files'))
  async uploadFiles(
    @Query() query: UploadRequestDto,
    @UploadedFiles(new ValidateFilesPipe()) files: Express.Multer.File[],
  ): Promise<File[]> {
    return await this.storageService.uploadFiles(files, query.isPublic);
  }
}
