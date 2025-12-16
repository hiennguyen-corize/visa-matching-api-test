import {
  Controller,
  Get,
  HttpStatus,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SystemService } from './system.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { OptionalJwtAuthGuard } from 'src/auth/guards/optionalJwt.guard';
import { System } from './entities/system.entity';

@ApiTags('system')
@Controller('system')
@ApiBearerAuth()
@UseGuards(OptionalJwtAuthGuard)
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @Get('by-keys')
  @ApiOperation({ summary: 'Get system by key' })
  @ApiQuery({
    name: 'queryKeys',
    required: true,
    type: String,
    description: 'Comma-separated list of keys',
    example: '1,2,3',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get system by key',
    type: [System],
  })
  async getSystemByKey(
    @Req() req,
    @Query('queryKeys') queryKeys: string,
  ): Promise<System[]> {
    return this.systemService.getSystemByKeys(req, queryKeys);
  }
}
