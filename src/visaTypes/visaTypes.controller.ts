import {
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Controller,
  HttpCode,
  HttpStatus,
  Body,
  Post,
  Put,
} from '@nestjs/common';
import { VisaTypesService } from './visaTypes.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { VisaType } from './entities/visaType.entity';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { visaTypeError } from './visaTypes.error';
import { CreateVisaTypeRequestDto } from './dto/createVisaTypeRequest.dto';

import { CreateVisaTypeResponseDto } from './dto/createVisaTypeResponse.dto';
import { UpdateVisaTypeRequestDto } from './dto/updateVisaTypeRequest.dto';
import { GetCookie } from 'src/decorators/getCookie.decorator';
import { LANGUAGE_COOKIE_NAME } from 'src/utils/constants';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
} from 'src/common/swagger/swagger.decorator';

@ApiTags('Visa Type')
@Controller({ path: 'visa-types', version: '1' })
export class VisaTypesController {
  constructor(private readonly visaTypesService: VisaTypesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get a list of visa types',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of visa types',
    type: VisaType,
    isArray: true,
  })
  async findAll(
    @GetCookie(LANGUAGE_COOKIE_NAME) lang: string,
  ): Promise<VisaType[]> {
    return this.visaTypesService.findAll(lang);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get information of the visa type',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get information of the visa type',
    type: VisaType,
  })
  async getById(
    @Param('id', ParseIntPipe) id: number,
    @GetCookie(LANGUAGE_COOKIE_NAME)
    lang: string,
  ): Promise<VisaType> {
    return this.visaTypesService.findById(id, lang);
  }

  @Post()
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create a new visa type (admin only)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
    type: CreateVisaTypeResponseDto,
  })
  @ApiConflictResponse(visaTypeError.NAME_ALREADY_EXISTS)
  create(@Body() payload: CreateVisaTypeRequestDto): Promise<VisaType> {
    return this.visaTypesService.create(payload);
  }

  @Put(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update a visa type by ID (admin only)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiNotFoundResponse(visaTypeError.VISA_TYPE_NOT_FOUND)
  @ApiConflictResponse(visaTypeError.NAME_ALREADY_EXISTS)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() payload: UpdateVisaTypeRequestDto,
    @GetCookie(LANGUAGE_COOKIE_NAME) lang: string,
  ): Promise<VisaType> {
    return this.visaTypesService.update(id, payload, lang);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a visa type by ID (admin only)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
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
          example: visaTypeError.VISA_TYPE_NOT_FOUND,
        },
        code: { type: 'number', example: HttpStatus.NOT_FOUND },
      },
    },
  })
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.visaTypesService.delete(id);
  }
}
