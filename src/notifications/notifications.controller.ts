import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { GetNotificationsRequestDto } from './dto/GetNotificationsRequest.dto';
import { GetNotificationsResponseDto } from './dto/GetNotificationsResponse.dto';
import { ApiNotFoundResponse } from 'src/common/swagger/swagger.decorator';
import { notificationError } from './notification.error';
import { CountNotificationRequestDto } from './dto/countNotificationRequest.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'notifications', version: '1' })
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get list of notifications by userid',
  })
  @ApiResponse({
    type: GetNotificationsResponseDto,
    description: 'Get list of notifications by userid',
  })
  async getNotificationsByUserId(
    @Req() req,
    @Query() query: GetNotificationsRequestDto,
  ) {
    return await this.notificationsService.getNotificationsByUserId(req, query);
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Toggle notification read status' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Updated read status',
  })
  @ApiNotFoundResponse(notificationError.NOTIFICATION_NOT_FOUND)
  async toggleReadStatus(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.notificationsService.markAsRead(req.user.id, id);
  }

  @Get('count')
  @ApiOperation({
    summary: 'Count notifications by user (filter by isRead optional)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Return notification count',
    schema: {
      example: { count: 5 },
    },
  })
  async countNotifications(
    @Req() req,
    @Query() queries: CountNotificationRequestDto,
  ) {
    return this.notificationsService.countByUserId(req.user.id, queries);
  }
}
