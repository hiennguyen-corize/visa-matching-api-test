import {
  Body,
  Controller,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiNotFoundResponse } from 'src/common/swagger/swagger.decorator';
import { CreateMailRemindRequestDto } from './dto/CreateMailRemindRequest.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { authErrorMessages } from 'src/auth/auth.error';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';

@ApiTags('Send Mail')
@ApiBearerAuth()
@Controller('send-mail')
@UseGuards(JwtAuthGuard)
export class MailController {
  constructor(
    private readonly consultationServices: ConsultationRequestsService,
  ) {}

  @Post('remind')
  @ApiOperation({ summary: 'Send mail to remind user' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Success',
  })
  @ApiNotFoundResponse(authErrorMessages.USER_NOT_FOUND)
  async sendMailRemindForConsultation(
    @Req() req,
    @Body() payload: CreateMailRemindRequestDto,
  ) {
    return this.consultationServices.sendMailRemindForConsultation(
      req,
      payload,
    );
  }
}
