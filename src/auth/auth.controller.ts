import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';

import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { userErrorMessages } from '../users/user.error';
import { GoogleAuthGuard } from './guards/google.guard';
import { FacebookAuthGuard } from './guards/facebook.guard';
import { SocialAccountType } from 'src/socialAccounts/types/socialAccount.type';
import { JwtAuthGuard } from './guards/jwt.guard';
import { LocalAuthGuard } from './guards/local.guard';
import { JwtRefreshGuard } from './guards/jwtRefresh.guard';
import { LoginResponseDto } from './dto/loginResponse.dto';
import { RefreshTokenResponseDto } from './dto/refreshTokenResponse.dto';
import { GetMeResponseDto } from './dto/getMeResponse.dto';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import { CreateUserResponseDto } from 'src/users/dto/createUserResponse.dto';
import { LoginRequestDto } from './dto/loginRequest.dto';
import { ResetPasswordRequestDto } from './dto/resetPasswordRequest.dto';
import { authErrorMessages } from './auth.error';
import { verifiedErrorMessages } from 'src/verified/verified.error';
import { SendVerifyMailRequestDto } from './dto/sendVerifyMailRequest.dto';
import { VerifyMailRequestDto } from './dto/verifyMailRequest.dto';
import { SendOtpToEmailRequestDto } from './dto/sendOtpToEmailRequest.dto';
import { OtpType } from './types/auth.type';
import { ChangePasswordRequestDto } from './dto/changePasswordRequest.dto';
import { CustomThrottlerGuard } from './guards/throttler.guard';
import { ApiBadRequestResponse } from 'src/common/swagger/swagger.decorator';
import { VerifyCodeRequestDto } from './dto/verifyCodeRequest.dto';
import { VerifyCodeResponseDto } from './dto/verifyCodResponse.dto';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';
import { UserRole } from 'src/users/types/user.type';
import { minutes, Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiBody({ type: CreateUserRequestDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User registered successfully',
    type: CreateUserRequestDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: `${userErrorMessages.EMAIL_ALREADY_EXISTS} or ${userErrorMessages.PHONE_NUMBER_ALREADY_EXISTS}`,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'role must be one of the following values: 1, 2',
  })
  register(
    @Body() payload: CreateUserRequestDto,
  ): Promise<CreateUserResponseDto> {
    return this.authService.register(payload);
  }

  @UseGuards(LocalAuthGuard)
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
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
        code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  async login(@Req() req, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(req.user, res);
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh-token')
  @ApiOperation({ summary: 'Get a new refresh token' })
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: HttpStatus.OK,
    description:
      'Returns a new access token in response body. A new refresh token is also issued and sent via Set-Cookie header (HttpOnly)',
    type: RefreshTokenResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
        code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  async refreshToken(@Req() req, @Res({ passthrough: true }) res: Response) {
    return this.authService.refreshToken(req.user, res);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CustomThrottlerGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get me' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Get me successfully',
    type: GetMeResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
        code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  getProfile(@Req() req) {
    return this.authService.me(req.user.id);
  }

  @Get('google')
  @ApiOperation({ summary: 'Redirect to Google OAuth login page' })
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {}

  @Get('google/redirect')
  @ApiOperation({
    summary: 'Handle Google OAuth callback and authenticate user',
  })
  @UseGuards(GoogleAuthGuard)
  googleAuthRedirect(@Req() req, @Res({ passthrough: true }) res: Response) {
    return this.authService.socialLogin(
      SocialAccountType.GOOGLE,
      req.user,
      res,
    );
  }

  @Get('facebook')
  @ApiOperation({ summary: 'Redirect to Facebook OAuth login page' })
  @UseGuards(FacebookAuthGuard)
  async facebookLogin() {}

  @Get('facebook/redirect')
  @ApiOperation({
    summary: 'Handle Facebook OAuth callback and authenticate user',
  })
  @UseGuards(FacebookAuthGuard)
  facebookLoginRedirect(@Req() req, @Res({ passthrough: true }) res: Response) {
    return this.authService.socialLogin(
      SocialAccountType.FACEBOOK,
      req.user,
      res,
    );
  }

  @Post('send-otp')
  @ApiOperation({ summary: 'Send otp to user email' })
  @ApiQuery({
    name: 'type',
    required: true,
    description: 'Type of OTP',
    enum: OtpType,
  })
  @ApiBody({ type: SendOtpToEmailRequestDto })
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Send otp successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Email not found',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: authErrorMessages.EMAIL_NOT_FOUND },
        code: { type: 'number', example: HttpStatus.BAD_REQUEST },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Too many requests',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: verifiedErrorMessages.TOO_MANY_REQUESTS,
        },
        code: { type: 'number', example: HttpStatus.TOO_MANY_REQUESTS },
      },
    },
  })
  async sendOtpToEmail(
    @Body() payload: SendOtpToEmailRequestDto,
    @Query('type') type: OtpType,
  ) {
    return this.authService.sendOtpToEmail(payload, type);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password when user forgets password',
    description: `This endpoint allows users to reset their password after verifying their identity via OTP sent to their email.
  Users must call the verify-code API first to confirm the OTP is valid and receive a verified id of code.
  Then, they call this reset-password endpoint with the verified id of code and the new password to complete the password reset process.
  If successful, the user's password will be updated, and the verification record will be removed to prevent reuse.`,
  })
  @ApiBody({ type: ResetPasswordRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Reset password successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid token',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: authErrorMessages.INVALID_TOKEN },
        code: { type: 'number', example: 400 },
      },
    },
  })
  resetPassword(
    @Body() payload: ResetPasswordRequestDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.modifyPassword(
      payload,
      OtpType.FORGOT_PASSWORD,
      res,
    );
  }

  @Post('send-verification-mail')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request verify email' })
  @ApiBody({ type: SendVerifyMailRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Send code successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Email not found',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: authErrorMessages.EMAIL_NOT_FOUND },
        code: { type: 'number', example: HttpStatus.NOT_FOUND },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Too many requests',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: verifiedErrorMessages.TOO_MANY_REQUESTS,
        },
        code: { type: 'number', example: HttpStatus.TOO_MANY_REQUESTS },
      },
    },
  })
  sendVerificationMail(@Body() payload: SendVerifyMailRequestDto) {
    return this.authService.sendVerificationMail(payload);
  }

  @Post('verify-mail')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify email' })
  @ApiBody({ type: VerifyMailRequestDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Verify mail successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Email not found',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: authErrorMessages.EMAIL_NOT_FOUND },
        code: { type: 'number', example: HttpStatus.NOT_FOUND },
      },
    },
  })
  verifyEmail(@Body() payload: VerifyMailRequestDto) {
    return this.authService.verifyMail(payload);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Logout current user',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User logged out successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Unauthorized' },
        code: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      },
    },
  })
  async logout(@Req() req): Promise<{ message: string }> {
    await this.authService.logout({ id: req.user.id });
    return { message: 'User logged out successfully' };
  }

  @Post('change-password')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Change password' })
  @ApiBody({ type: ChangePasswordRequestDto })
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Change password successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Password not match',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: authErrorMessages.PASSWORD_NOT_MATCH,
        },
        code: { type: 'number', example: HttpStatus.BAD_REQUEST },
      },
    },
  })
  async changePassword(
    @Req() req,
    @Body() payload: ChangePasswordRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    return this.authService.modifyPassword(
      payload,
      OtpType.CHANGE_PASSWORD,
      res,
    );
  }

  @Post('verify-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify OTP code before resetting password',
    description: `Users submit the OTP code sent to their email to verify their identity before resetting the password. 
      If the code is valid and not expired, the API will mark the verification record as used and return the id of verify code for the next reset-password step.`,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Verify code successfully',
    type: VerifyCodeResponseDto,
  })
  @ApiBadRequestResponse(verifiedErrorMessages.INVALID_CODE)
  verifyCode(
    @Body() payload: VerifyCodeRequestDto,
  ): Promise<VerifyCodeResponseDto> {
    return this.authService.verifyCode(payload.code);
  }

  @Patch('/agency/verify')
  @UseGuards(CustomThrottlerGuard)
  @Throttle({ default: { limit: 1, ttl: minutes(5) } })
  @ApiBearerAuth()
  @AuthenticatedRoles(UserRole.AGENCY)
  @ApiOperation({ summary: 'Agency request admin to approve' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Agency request admin to approve successfully',
  })
  @ApiBadRequestResponse(authErrorMessages.AGENCY_ALREADY_VERIFIED)
  async requestAdminApprove(@Req() req) {
    return this.authService.requestAdminApprove(req);
  }
}
