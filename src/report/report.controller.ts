import { Controller, Get, HttpStatus, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { ReportService } from './report.service';
import { GetReportStatisticsResponseDto } from './dto/getReportStatisticsResponse.dto';
import { GetReportStatisticsRequestDto } from './dto/getReportStatisticsRequest.dto';
import { GetReportChartDto } from './dto/getReportChartRequest.dto';
import { GetReportChartResponseDto } from './dto/getReportChartResponse.dto';

@ApiTags('Report')
@Controller({ path: 'report', version: '1' })
@ApiBearerAuth()
@AuthenticatedRoles(UserRole.ADMIN, UserRole.AGENCY)
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get('statistics')
  @ApiOperation({
    summary: 'Get report statistics overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetReportStatisticsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Forbidden resource' },
      },
    },
  })
  async reportStatisticsOverview(
    @Query() options: GetReportStatisticsRequestDto,
    @Req() req,
  ): Promise<GetReportStatisticsResponseDto> {
    return this.reportService.getReportStatistics(options, req.user);
  }

  @Get('chart')
  @ApiOperation({
    summary: 'Get report chart overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    isArray: true,
    type: GetReportChartResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Forbidden resource' },
      },
    },
  })
  async reportChartOverview(
    @Query() options: GetReportChartDto,
    @Req() req,
  ): Promise<GetReportChartResponseDto[]> {
    return this.reportService.getReportChart(options, req.user);
  }
}
