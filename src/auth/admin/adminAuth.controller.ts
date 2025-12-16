import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LoginResponseDto } from '../dto/loginResponse.dto';
import { LoginRequestDto } from '../dto/loginRequest.dto';
import { AdminLocalAuthGuard } from './guards/adminLocal.guard';
import { Response } from 'express';
import { AdminAuthService } from './adminAuth.service';
import { ApiUnauthorizeResponse } from 'src/common/swagger/swagger.decorator';

@ApiTags('Admin auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @UseGuards(AdminLocalAuthGuard)
  @Post('login')
  @ApiOperation({ summary: 'Login' })
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: LoginRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description:
      'Login successfully. A new refresh token is also issued and sent via Set-Cookie header (HttpOnly).',
    type: LoginResponseDto,
  })
  @ApiUnauthorizeResponse('Unauthorized. Not authenticated.')
  async login(@Req() req, @Res({ passthrough: true }) res: Response) {
    return this.adminAuthService.login(req.user, res);
  }
}
