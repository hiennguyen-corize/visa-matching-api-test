import { NotificationsService } from 'src/notifications/notifications.service';
import { AgencyService } from 'src/agency/agency.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from 'src/users/user.service';
import { CreateUserResponseDto } from 'src/users/dto/createUserResponse.dto';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import { User } from 'src/users/entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { RefreshTokenService } from 'src/tokens/refreshToken.service';
import { Response } from 'express';
import { NullableType } from 'src/utils/nullable.type';
import { SocialAccountService } from 'src/socialAccounts/socialAccount.service';
import { SocialAccountType } from 'src/socialAccounts/types/socialAccount.type';
import { cookieConfig } from 'src/config/cookie.config';
import { SocialAccount } from 'src/socialAccounts/entities/socialAccount.entity';
import { authErrorMessages } from './auth.error';
import { VerifiedService } from 'src/verified/verified.service';
import { Verified } from 'src/verified/entities/verified.entity';
import { MailService } from 'src/mails/mail.service';
import { DataSource, IsNull, MoreThan } from 'typeorm';
import { SendOtpToEmailRequestDto } from './dto/sendOtpToEmailRequest.dto';
import { createTransaction } from 'src/utils/typeormTransaction';
import { SendVerifyMailRequestDto } from './dto/sendVerifyMailRequest.dto';
import { getSystemMail, successMessage } from 'src/utils/common';
import { ModifyPasswordRequestDto } from './dto/modifyPasswordRequest.dto';
import { VerifyCodeResponseDto } from './dto/verifyCodResponse.dto';
import { userErrorMessages } from 'src/users/user.error';
import { AuthType } from './strategy/google.strategy';
import appConfig from 'src/config/app.config';
import { OtpType } from './types/auth.type';
import { CreateNotificationDto } from 'src/notifications/dto/CreateNotification.dto';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { SendDynamicMailRequestDto } from 'src/mails/dto/SendDynamicMailRequest.dto';
import {
  formatMailContent,
  linksForMail,
  mailContent,
  subjectMail,
} from 'src/config/mail.config';
import { agencyNotificationMessages } from 'src/agency/types/agencyNotificationMessage';
import { SystemAdminService } from 'src/system/admin/systemAdmin.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly socialAccountService: SocialAccountService,
    private readonly verifiedService: VerifiedService,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,
    private readonly agencyService: AgencyService,
    private readonly notificationsService: NotificationsService,
    private readonly systemAdminService: SystemAdminService,
  ) {}

  register(payload: CreateUserRequestDto): Promise<CreateUserResponseDto> {
    return this.usersService.create(payload);
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<NullableType<Omit<User, 'password'>>> {
    const user = await this.usersService.findOne({
      where: { email, socialAccount: { id: IsNull() } },
    });

    const isPasswordValid = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (user && isPasswordValid) {
      const { password: _, ...userWithoutPassword } = user;

      return userWithoutPassword;
    }

    return null;
  }

  async socialLogin(
    provider: SocialAccountType,
    profile: CreateUserRequestDto & {
      providerId: string;
      firstName: string;
      lastName: string;
      agreedTerms?: boolean;
      authType?: AuthType;
    },
    res: Response,
  ) {
    const { email, providerId } = profile;
    const userName = email?.split('@')[0];

    profile.agreedTerms = true;

    profile.userName = userName || '';
    profile.fullName = `${profile.firstName} ${profile.lastName}`;

    const socialAccount = await this.socialAccountService.findOne({
      where: { provider, providerId },
    });

    const user = email
      ? await this.handleLoginWithEmailProvider(
          email,
          socialAccount,
          provider,
          providerId,
          profile,
          res,
        )
      : await this.handleLoginWithoutEmailProvider(
          socialAccount,
          provider,
          providerId,
          profile,
          res,
        );

    const accessToken = this.generateAccessToken(user);

    const newRefreshToken = await this.refreshTokenService.create(user);

    res.cookie('refreshToken', newRefreshToken, cookieConfig);

    this.sendAuthSuccessResponse(res, accessToken);
  }

  async login(user: Pick<User, 'id' | 'email' | 'isActive'>, res: Response) {
    if (!user.isActive) {
      throw new UnauthorizedException();
    }

    const accessToken = this.generateAccessToken(user);

    const newRefreshToken = await this.refreshTokenService.create(user);

    res.cookie('refreshToken', newRefreshToken, cookieConfig);

    return { accessToken };
  }

  async refreshToken(user: Pick<User, 'id'>, res: Response) {
    const accessToken = this.generateAccessToken(user);

    const newRefreshToken = await this.refreshTokenService.create(user);

    res.cookie('refreshToken', newRefreshToken, cookieConfig);

    return {
      accessToken,
    };
  }

  async me(id: User['id']): Promise<NullableType<Omit<User, 'password'>>> {
    const user = await this.usersService.findById(id);

    const { password: _, ...userWithoutPassword } = user;

    return userWithoutPassword;
  }

  async sendOtpToEmail(
    payload: SendOtpToEmailRequestDto,
    type: OtpType,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(payload.email);

    if (!user) {
      throw new BadRequestException(authErrorMessages.EMAIL_NOT_FOUND);
    }

    const code = await this.verifiedService.create(user.email);

    if (process.env.NODE_ENV === appConfig.environment.test) {
      return { message: code };
    }

    let forgotPasswordLink = '';
    if (type === OtpType.FORGOT_PASSWORD) {
      forgotPasswordLink = `forgot-password`;
    } else if (type === OtpType.CHANGE_PASSWORD) {
      forgotPasswordLink = `account/profile`;
    }

    await this.mailService.sendMailForgotPassword(
      user.email,
      code,
      type,
      forgotPasswordLink,
    );

    return { ...successMessage };
  }

  async verifyCode(code: string): Promise<VerifyCodeResponseDto> {
    const verifiedCode = await this.verifiedService.verifyCode(code);

    return { verifiedCodeId: verifiedCode.id };
  }

  async modifyPassword(
    payload: ModifyPasswordRequestDto,
    type: OtpType,
    res?: Response,
  ): Promise<void> {
    const { verifiedCodeId, newPassword } = payload;

    const verified = await this.verifiedService.findOne({
      where: { id: verifiedCodeId },
      relations: { user: { socialAccount: true } },
    });

    if (!verified || verified.isUsed) {
      throw new BadRequestException(authErrorMessages.INVALID_CODE);
    }

    if (!verified.user.socialAccount) {
      const duplicatePassword = await bcrypt.compare(
        newPassword,
        verified.user.password,
      );

      if (duplicatePassword && type === OtpType.CHANGE_PASSWORD) {
        throw new BadRequestException(authErrorMessages.DUPLICATE_OLD_PASSWORD);
      }
    }

    const salt = await bcrypt.genSalt();

    verified.user.password = await bcrypt.hash(newPassword, salt);

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(User)
        .update(verified.user.id, { password: verified.user.password });

      await queryBuilder.manager
        .getRepository(Verified)
        .update(verified, { isUsed: true });

      await queryBuilder.manager
        .getRepository(Verified)
        .update(verified.id, { isUsed: true });
    });

    if (verified.user) {
      const newRefreshToken = await this.refreshTokenService.create(
        verified.user,
      );
      res.cookie('refreshToken', newRefreshToken, cookieConfig);
    }
  }

  async sendVerificationMail(payload: SendVerifyMailRequestDto): Promise<void> {
    const user = await this.usersService.findOne({
      where: { email: payload.email, isActive: false },
    });

    if (!user) {
      throw new BadRequestException(authErrorMessages.EMAIL_NOT_FOUND);
    }

    const code = await this.verifiedService.create(user.email);

    const link = `${process.env.CLIENT_URL}/forgot-password`;
    await this.mailService.sendCodeVerifyMail(user.email, code, link);
  }

  async verifyMail(payload: {
    email: User['email'];
    code: Verified['code'];
  }): Promise<void> {
    const { email, code } = payload;

    const existingUser = await this.usersService.findOne({
      where: { email, isActive: false },
    });

    if (!existingUser) {
      throw new BadRequestException(authErrorMessages.EMAIL_NOT_FOUND);
    }

    const existingCode = await this.verifiedService.findOne({
      where: {
        user: { id: existingUser.id },
        code,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
      relations: { user: true },
    });

    if (!existingCode) {
      throw new BadRequestException(authErrorMessages.INVALID_CODE);
    }

    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      await queryBuilder.manager
        .getRepository(User)
        .update(existingCode.user.id, { isActive: true });

      await queryBuilder.manager
        .getRepository(Verified)
        .update(existingCode.id, { isUsed: true });
    });
  }

  generateAccessToken(user: Pick<User, 'id'>): string {
    return this.jwtService.sign({
      id: user.id,
    });
  }

  private async handleLoginWithEmailProvider(
    email: string,
    socialAccount: SocialAccount | null,
    provider: SocialAccountType,
    providerId: string,
    profile: CreateUserRequestDto & {
      authType?: AuthType;
    },
    res: Response,
  ): Promise<CreateUserResponseDto> {
    const user = await this.usersService.findOne({ where: { email } });
    if (user && socialAccount && !user.isActive) {
      this.sendAuthErrorResponse(res, authErrorMessages.USER_DEACTIVATED);
      return;
    }

    if (user && socialAccount) {
      return user;
    }

    if ((!user && socialAccount) || (user && !socialAccount)) {
      this.sendAuthErrorResponse(
        res,
        authErrorMessages.SOCIAL_ACCOUNT_AND_USER_CONFLICT,
      );
      return;
    }

    if (!user && !socialAccount) {
      if (!profile.agreedTerms) {
        this.sendAuthErrorResponse(
          res,
          userErrorMessages.USER_MUST_AGREE_TO_TERMS_AND_CONDITIONS,
        );
        return;
      }

      const newUser = await this.usersService.create({
        ...profile,
        isActive: true,
      });

      await this.socialAccountService.create({
        provider,
        providerId,
        userId: newUser.id,
      });
      return newUser;
    }

    return user;
  }

  private async handleLoginWithoutEmailProvider(
    socialAccount: SocialAccount | null,
    provider: SocialAccountType,
    providerId: string,
    profile: CreateUserRequestDto & {
      firstName: string;
      lastName: string;
      authType?: AuthType;
    },
    res: Response,
  ): Promise<CreateUserResponseDto> {
    if (socialAccount) {
      const user = await this.usersService.findOne({
        where: { socialAccount: { id: socialAccount.id } },
      });

      if (!user) {
        this.sendAuthErrorResponse(res, authErrorMessages.USER_NOT_FOUND);
        return;
      }

      return user;
    }

    const userName = `${profile.lastName} ${profile.firstName}`;
    profile.agreedTerms = true;

    const newUser = await this.usersService.create({
      ...profile,
      userName,
      isActive: true,
    });

    await this.socialAccountService.create({
      provider,
      providerId,
      userId: newUser.id,
    });

    return newUser;
  }

  private sendAuthSuccessResponse(res: Response, accessToken: string): void {
    const html = `
      <script>
        window.opener?.postMessage({
          type: 'AUTH_SUCCESS',
          accessToken: "${accessToken}",
        }, "${process.env.CLIENT_URL}");
        window.close();
      </script>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  private sendAuthErrorResponse(res: Response, message?: string): void {
    const html = `
      <script>
        window.opener?.postMessage({
          type: 'AUTH_FAILED',
          message: "${message || 'AUTH_FAILED'}",
        }, "${process.env.CLIENT_URL}");
        window.close();
      </script>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }

  async logout(user: Pick<User, 'id'>): Promise<void> {
    await this.refreshTokenService.delete({
      id: user.id,
    });
  }

  async requestAdminApprove(req) {
    const agency = await this.agencyService.findByUserId(req.user.id);

    if (agency.isVerified) {
      throw new BadRequestException(authErrorMessages.AGENCY_ALREADY_VERIFIED);
    }

    const admins = await this.usersService.getListAdmins();

    if (!admins?.length) {
      throw new NotFoundException(authErrorMessages.ADMIN_NOT_FOUND);
    }

    const notificationData: CreateNotificationDto = {
      authorId: agency.user.id,
      receiverId: null,
      title: agencyNotificationMessages.requestApprove.title,
      content: agencyNotificationMessages.requestApprove.content,
      status: NotificationStatusType.SUCCESS,
      data: { user: { id: agency.user.id } },
    };

    const system = await this.systemAdminService.getSystem();
    const { subjectMailSystem, mailContentSystem } = getSystemMail({
      system,
    });

    const subject =
      subjectMailSystem?.requestApprove || subjectMail.requestApprove;

    const templateContent =
      mailContentSystem?.requestApproveAgency ||
      mailContent.requestApproveAgency;

    const mailData: SendDynamicMailRequestDto = {
      to: admins[0].email,
      content: formatMailContent(templateContent, {
        fullName: agency.user.fullName,
      }),
      viewLink: `${linksForMail.requestApproveAgency}${agency.user.id}`,
      subject,
    };

    await Promise.allSettled([
      this.notificationsService.create(notificationData),
      this.mailService.sendDynamicMail(mailData),
    ]);
  }
}
