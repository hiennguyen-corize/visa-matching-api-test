import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TwilioService } from './twilio.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateConversationResponseDto } from './dto/createConversationResponse.dto';
import { twilioErrorMessages } from './twilio.error';
import { JwtAuthGuard } from 'src/auth/guards/jwt.guard';
import { CreateConversationRequestDto } from './dto/createConversationRequest.dto';
import { successMessage } from 'src/utils/common';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { GetAllConversationRequestDto } from './dto/getAllConversationRequest.dto';
import { GetAllConversationsResponseDto } from './dto/getAllConversationResponse.dto';
import { ApiNotFoundResponse } from 'src/common/swagger/swagger.decorator';
import { TwilioRoom } from './entities/twilioRoom.entity';

@ApiTags('Twilio')
@Controller({
  path: 'twilio',
  version: '1',
})
export class TwilioController {
  constructor(private readonly twilioService: TwilioService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('token')
  @ApiOperation({ summary: 'Provide access token to login SDK Twilio' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: successMessage.message,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: twilioErrorMessages.USER_NOT_FOUND,
  })
  async createTwilioAccessToken(@Req() req): Promise<string> {
    return this.twilioService.createTwilioAccessToken(req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('conversation')
  @ApiOperation({ summary: 'Create conversation between user and agency' })
  @ApiBody({ type: CreateConversationRequestDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: successMessage.message,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description:
      twilioErrorMessages.USER_NOT_FOUND ||
      twilioErrorMessages.AGENCY_NOT_FOUND,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: twilioErrorMessages.CONVERSATION_ALREADY_EXIST,
  })
  async createConversation(
    @Req() req,
    @Body() payload: CreateConversationRequestDto,
  ): Promise<CreateConversationResponseDto> {
    return await this.twilioService.createConversation(req, payload);
  }

  @Get('/conversations/:userId')
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY, UserRole.USER)
  @ApiOperation({
    summary: 'Get list of conversation by userId',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
    type: GetAllConversationsResponseDto,
  })
  async findAll(
    @Req() req,
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: GetAllConversationRequestDto,
  ): Promise<GetAllConversationsResponseDto> {
    return this.twilioService.findAll(req, userId, query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('/consultation/:consultationId')
  @ApiOperation({ summary: 'Get twilio room by consultation id' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Success',
  })
  @ApiNotFoundResponse(twilioErrorMessages.TWILIO_ROOM_NOT_FOUND)
  async getTwilioRoomByConsultationId(
    @Req() req,
    @Param('consultationId', ParseIntPipe) consultationId: number,
  ): Promise<TwilioRoom> {
    return this.twilioService.getTwilioRoomByConsultationId(
      req,
      consultationId,
    );
  }
}
