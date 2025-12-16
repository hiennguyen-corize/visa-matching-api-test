import * as request from 'supertest';
import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { AuthModule } from '../src/auth/auth.module';
import { userErrorMessages } from 'src/users/user.error';
import { authErrorMessages } from 'src/auth/auth.error';
import { RefreshToken } from 'src/tokens/entities/refreshToken.entity';
import {
  generateFakeVietnamPhoneNumber,
  mockupRegisterAndLoginData,
} from 'src/helpers/mockups/users/mockupUsers.helper';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import { UserRole } from 'src/users/types/user.type';
import {
  createAdminAndLogin,
  registerAndLogin,
} from 'src/helpers/test/auth.helper';
import { ChangePasswordRequestDto } from 'src/auth/dto/changePasswordRequest.dto';
import { OtpType } from 'src/auth/types/auth.type';
import { verifiedErrorMessages } from 'src/verified/verified.error';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    dataSource = app.get(DataSource);
  });

  afterEach(async () => {
    await Promise.all([dataSource.query(`DELETE FROM "user"`)]);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user successfully', async () => {
      const payload = {
        email: 'test@example.com',
        userName: 'test',
        password: 'securePass123',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: UserRole.USER,
        agreedTerms: true,
        fullName: 'user',
        isBusiness: false,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('id');
      expect(res.body.email).toBe(payload.email);
    });

    it('should fail to register a new user if they do not agree to the terms and conditions', async () => {
      const userPayload = mockupRegisterAndLoginData(1, UserRole.USER, false);

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userPayload[0])
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        userErrorMessages.USER_MUST_AGREE_TO_TERMS_AND_CONDITIONS,
      );
    });

    it('should throw bad request if role is invalid', async () => {
      const payload = {
        email: 'invalidrole@example.com',
        userName: 'test',
        password: 'securePass123',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: 'GUEST',
        fullName: 'user',
        isBusiness: false,
      };

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should throw bad request if phone number is invalid', async () => {
      const payload = {
        email: 'phoneNumber@example.com',
        userName: 'test',
        password: 'securePass123',
        phoneNumber: '098765',
        role: UserRole.USER,
        fullName: 'user',
        isBusiness: false,
        agreedTerms: true,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.INVALID_PHONE_NUMBER,
      );
    });

    it('should throw bad request if email is missing', async () => {
      const payload = {
        password: 'securePass123',
        userName: 'test',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: UserRole.ADMIN,
        fullName: 'user',
        isBusiness: false,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
      );
    });

    it('should throw bad request if password is missing', async () => {
      const payload = {
        email: 'missingpass@example.com',
        userName: 'test',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: UserRole.ADMIN,
        fullName: 'user',
        isBusiness: false,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.PASSWORD_SHOULD_NOT_BE_EMPTY,
      );
    });

    it('should throw conflict if email already exists', async () => {
      await request(app.getHttpServer()).post('/auth/register').send({
        email: 'exist@example.com',
        password: 'hashed_password',
        userName: 'test',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: UserRole.USER,
        agreedTerms: true,
        fullName: 'user',
        isBusiness: false,
      });

      await dataSource.query(
        `UPDATE "user" SET "is_active" = true WHERE "email" = 'exist@example.com'`,
      );

      const payload = {
        email: 'exist@example.com',
        password: 'securePass123',
        userName: 'test',
        phoneNumber: generateFakeVietnamPhoneNumber(),
        role: UserRole.USER,
        agreedTerms: true,
        fullName: 'user',
        isBusiness: false,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.CONFLICT);

      expect(res.body.message).toContain(
        userErrorMessages.EMAIL_ALREADY_EXISTS,
      );
    });

    it('should throw conflict if phone number already exists', async () => {
      await request(app.getHttpServer()).post('/auth/register').send({
        email: 'mail@example.com',
        password: 'hashed_password',
        userName: 'test',
        phoneNumber: '0901234567',
        role: UserRole.USER,
        agreedTerms: true,
        fullName: 'user',
        isBusiness: false,
      });

      await dataSource.query(
        `UPDATE "user" SET "is_active" = true WHERE "email" = 'mail@example.com'`,
      );

      const payload = {
        email: 'mail1@example.com',
        password: 'securePass123',
        userName: 'test',
        phoneNumber: '0901234567',
        role: UserRole.USER,
        agreedTerms: true,
        fullName: 'user',
        isBusiness: false,
      };

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(HttpStatus.CONFLICT);

      expect(res.body.message).toContain(
        userErrorMessages.PHONE_NUMBER_ALREADY_EXISTS,
      );
    });
  });

  describe('/auth/login (POST)', () => {
    const userData = {
      email: 'testlogin@example.com',
      password: 'securePass123',
      userName: 'test',
      phoneNumber: generateFakeVietnamPhoneNumber(),
      role: UserRole.USER,
      agreedTerms: true,
      fullName: 'user',
      isBusiness: false,
    };

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(HttpStatus.CREATED);
    });

    it('Should fail to log in with correct credentials if the account is not active.', async () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should throw unauthorized if password is incorrect', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: userData.email,
          password: 'wrongPassword',
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });

    it('should throw unauthorized if email does not exist', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'notexist@example.com',
          password: 'somePassword',
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });

    it('should throw bad request if missing email', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          password: userData.password,
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });

    it('should throw bad request if missing password', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: userData.email,
        })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });
  });

  describe('/auth/refresh-token (POST)', () => {
    const userData = {
      email: 'refreshtest@example.com',
      password: 'securePass123',
      userName: 'test',
      phoneNumber: generateFakeVietnamPhoneNumber(),
      role: UserRole.USER,
      agreedTerms: true,
      fullName: 'user',
      isBusiness: false,
    };

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(HttpStatus.CREATED);
    });

    it('should return unauthorized if refreshToken cookie is missing', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/refresh-token')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });

    it('should return unauthorized if refreshToken cookie is invalid', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/refresh-token')
        .set('Cookie', 'refreshToken=invalid.token.here')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body.message).toBe('Unauthorized');
    });
  });

  describe('/auth/send-otp?type=type (POST)', () => {
    const email = 'forgot@example.com';
    const password = 'forgotPass123';

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email,
          password,
          userName: 'test',
          phoneNumber: generateFakeVietnamPhoneNumber(),
          role: UserRole.USER,
          agreedTerms: true,
          fullName: 'user',
          isBusiness: false,
        })
        .expect(HttpStatus.CREATED);
    });

    it('should return 200 if email exists', async () => {
      await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.FORGOT_PASSWORD}`)
        .send({ email })
        .expect(HttpStatus.OK);
    });

    it('should return 404 if email does not exist', async () => {
      const res = await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.FORGOT_PASSWORD}`)
        .send({ email: 'notfound@example.com' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(userErrorMessages.EMAIL_NOT_FOUND);
    });

    it('should return 400 if email is missing', async () => {
      const res = await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.FORGOT_PASSWORD}`)
        .send({})
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
      );
    });

    it('should return 400 if email is invalid format', async () => {
      const res = await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.FORGOT_PASSWORD}`)
        .send({ email: 'invalid-email' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
      );
    });
  });

  describe('/auth/reset-password (POST)', () => {
    const email = 'reset@example.com';
    const oldPassword = 'oldPass123';
    const newPassword = 'newPass456';

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email,
          password: oldPassword,
          userName: 'test',
          phoneNumber: generateFakeVietnamPhoneNumber(),
          role: UserRole.USER,
          agreedTerms: true,
          fullName: 'user',
          isBusiness: false,
        })
        .expect(HttpStatus.CREATED);

      await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.FORGOT_PASSWORD}`)
        .send({ email })
        .expect(HttpStatus.OK);
    });

    it('should reset password with correct OTP', async () => {
      const [user] = await dataSource.query(
        `SELECT id FROM "user" WHERE email = $1`,
        [email],
      );

      const [res] = await dataSource.query(
        `SELECT id, code, expires_at, is_used FROM "verified" WHERE "user_id" = $1 ORDER BY "created_at" DESC LIMIT 1`,
        [user.id],
      );

      const id = res?.id;

      expect(id).toBeDefined();

      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          verifiedCodeId: id,
          newPassword,
        })
        .expect(HttpStatus.OK);
    });

    it('should return 400 if verifiedCodeId is invalid', async () => {
      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          verifiedCodeId: 10000,
          password: newPassword,
        })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 400 if password is missing', async () => {
      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          id: 10,
        })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 400 if verifiedCodeId is missing', async () => {});

    it('should return 400 if OTP is missing', async () => {
      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          password: newPassword,
        })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/auth/send-verification-mail (POST)', () => {
    const email = 'verifytest@example.com';
    const password = 'securePass123';

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email,
          password,
          userName: 'test',
          phoneNumber: generateFakeVietnamPhoneNumber(),
          role: UserRole.USER,
          agreedTerms: true,
          fullName: 'user',
          isBusiness: false,
        })
        .expect(HttpStatus.CREATED);
    });

    it('should send verification mail successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/send-verification-mail')
        .send({ email })
        .expect(HttpStatus.OK);

      expect(res.body).toEqual({});
    });

    it('should return 400 if email does not exist', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/send-verification-mail')
        .send({ email: 'nonexist@example.com' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(authErrorMessages.EMAIL_NOT_FOUND);
    });
  });

  describe('/auth/verify-mail (POST)', () => {
    const email = 'verifycode@example.com';
    const password = 'securePass123';

    let code: string;

    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email,
          password,
          userName: 'test',
          phoneNumber: generateFakeVietnamPhoneNumber(),
          role: UserRole.USER,
          agreedTerms: true,
          fullName: 'user',
          isBusiness: false,
        })
        .expect(HttpStatus.CREATED);

      await request(app.getHttpServer())
        .post('/auth/send-verification-mail')
        .send({ email })
        .expect(HttpStatus.OK);

      const result = await dataSource.query(
        `SELECT id FROM "user" WHERE email = $1 ORDER BY created_at DESC LIMIT 1`,
        [email],
      );

      const verified = await dataSource.query(
        `SELECT code FROM "verified" WHERE user_id = $1`,
        [result?.[0]?.id],
      );

      code = verified?.[0]?.code;
    });

    it('should verify mail successfully', async () => {
      await request(app.getHttpServer())
        .post('/auth/verify-mail')
        .send({ email, code })
        .expect(HttpStatus.OK);

      const user = await dataSource.query(
        `SELECT is_active FROM "user" WHERE email = $1`,
        [email],
      );
      expect(user[0].is_active).toBe(true);
    });

    it('should return 400 for invalid code', async () => {
      await request(app.getHttpServer())
        .post('/auth/verify-mail')
        .send({ email, code: 'invalidCode' })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 400 if email does not exist', async () => {
      await request(app.getHttpServer())
        .post('/auth/verify-mail')
        .send({ email: 'fake@example.com', code })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/auth/logout (POST)', () => {
    const userData = {
      email: 'test@example.com',
      password: 'securePass123',
      phoneNumber: generateFakeVietnamPhoneNumber(),
      userName: 'test',
      role: UserRole.USER,
      agreedTerms: true,
      fullName: 'user',
      isBusiness: false,
    };

    let user = null;

    beforeEach(async () => {
      const userRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(HttpStatus.CREATED);
      user = userRes.body;

      await dataSource.query(
        `UPDATE "user" SET "is_active" = true WHERE "email" = 'test@example.com'`,
      );
    });

    it('should logout successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: userData.email,
          password: userData.password,
        })
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('accessToken');
      expect(typeof res.body.accessToken).toBe('string');

      const userTokenBeforeLogout = await dataSource
        .getRepository(RefreshToken)
        .findOne({ where: { user: user.id } });

      expect(userTokenBeforeLogout).toBeDefined();

      await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Authorization', `Bearer ${res.body.accessToken}`)
        .expect(HttpStatus.OK);

      const userTokenAfterLogout = await dataSource
        .getRepository(RefreshToken)
        .findOne({ where: { user: user.id } });

      expect(userTokenAfterLogout).toBeNull();
    });
  });

  describe('/auth/change-password (POST)', () => {
    let user = null;

    beforeEach(async () => {
      const userData: CreateUserRequestDto = mockupRegisterAndLoginData(
        1,
        UserRole.USER,
      )[0];

      user = await registerAndLogin(app, dataSource, userData);
    });

    it('should return 200 if change password successfully', async () => {
      await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.CHANGE_PASSWORD}`)
        .send({ email: user.user.email })
        .expect(HttpStatus.OK);

      const [codeRes] = await dataSource.query(
        `SELECT id, code, expires_at, is_used FROM "verified" WHERE "user_id" = $1 ORDER BY "created_at" DESC LIMIT 1`,
        [user.user.id],
      );

      const verifiedCodeId = codeRes?.id;

      const payload: ChangePasswordRequestDto = {
        verifiedCodeId,
        newPassword: 'string',
      };

      await request(app.getHttpServer())
        .post('/auth/change-password')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: user.user.email, password: payload.newPassword })
        .expect(HttpStatus.OK);
    });

    it('should return 400 if invalid code', async () => {
      const payload: ChangePasswordRequestDto = {
        verifiedCodeId: 1000000,
        newPassword: 'string',
      };
      const res = await request(app.getHttpServer())
        .post('/auth/change-password')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(verifiedErrorMessages.INVALID_CODE);
    });

    it('should return 400 if duplicate old password', async () => {
      await request(app.getHttpServer())
        .post(`/auth/send-otp?type=${OtpType.CHANGE_PASSWORD}`)
        .send({ email: user.user.email })
        .expect(HttpStatus.OK);

      const [codeRes] = await dataSource.query(
        `SELECT id, code, expires_at, is_used FROM "verified" WHERE "user_id" = $1 ORDER BY "created_at" DESC LIMIT 1`,
        [user.user.id],
      );

      const verifiedCodeId = codeRes?.id;

      const payload: ChangePasswordRequestDto = {
        verifiedCodeId,
        newPassword: '12345678',
      };

      return request(app.getHttpServer())
        .post('/auth/change-password')
        .set('Authorization', `Bearer ${user.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/auth/agency/verify (PATCH)', () => {
    let agencyRes = null;

    beforeEach(async () => {
      agencyRes = await createInfoAgencyWithUser(app, dataSource);
    });

    it('should send request verified agency successfully', async () => {
      await dataSource.query(
        `UPDATE "agency" SET "is_verified" = $1 WHERE "id" = $2`,
        [false, agencyRes.agency.id],
      );

      await createAdminAndLogin(app, dataSource);

      await request(app.getHttpServer())
        .patch('/auth/agency/verify')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.OK);
    });

    it('should return 400 if agency is verified', async () => {
      await createAdminAndLogin(app, dataSource);

      const res = await request(app.getHttpServer())
        .patch('/auth/agency/verify')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        authErrorMessages.AGENCY_ALREADY_VERIFIED,
      );
    });
  });
});
