import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserModule } from '../users/user.module';
import { JwtModule } from '@nestjs/jwt';
import { GoogleStrategy } from './strategy/google.strategy';
import { SocialAccountModule } from 'src/socialAccounts/socialAccount.module';
import { FacebookStrategy } from './strategy/facebook.strategy';
import { PassportModule } from '@nestjs/passport';
import { LocalStrategy } from './strategy/local.strategy';
import { JwtStrategy } from './strategy/jwt.strategy';
import { JwtRefreshStrategy } from './strategy/jwtRefresh.strategy';
import { RefreshTokenModule } from '../tokens/refreshToken.module';
import appConfig from 'src/config/app.config';
import { VerifiedModule } from 'src/verified/verified.module';
import { MailModule } from 'src/mails/mail.module';
import { AgencyModule } from 'src/agency/agency.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { SystemModule } from 'src/system/system.module';
import { AdminAuthController } from './admin/adminAuth.controller';
import { AdminAuthService } from './admin/adminAuth.service';
import { AdminLocalStrategy } from './admin/strategy/AdminLocal.strategy';

@Module({
  imports: [
    UserModule,
    RefreshTokenModule,
    SocialAccountModule,
    PassportModule,
    RefreshTokenModule,
    VerifiedModule,
    MailModule,
    JwtModule.register({
      global: true,
      secret: process.env.TOKEN_SECRET,
      signOptions: { expiresIn: appConfig.accessTokenLifeTime },
    }),
    AgencyModule,
    NotificationsModule,
    SystemModule,
  ],
  controllers: [AuthController, AdminAuthController],
  providers: [
    AuthService,
    LocalStrategy,
    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    FacebookStrategy,
    AdminAuthService,
    AdminLocalStrategy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
