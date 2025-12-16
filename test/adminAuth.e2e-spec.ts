import { INestApplication, HttpStatus } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as request from 'supertest';

import { UserRole } from 'src/users/types/user.type';
import {
  createAdminAndLogin,
  registerAndLogin,
} from 'src/helpers/test/auth.helper';
import { setupTestApp } from 'src/helpers/test/init.helper';

describe('Admin Authentication (e2e)', () => {
  const ENDPOINT = '/admin/auth/login';
  const ADMIN_EMAIL = 'admin1@gmail.com';
  const ADMIN_PASSWORD = 'Password123!';

  let app: INestApplication;
  let dataSource: DataSource;

  const testContext = setupTestApp(app, dataSource, ['user']);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
    await createAdminAndLogin(app, dataSource, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: UserRole.ADMIN,
    });
  });

  it('should login as admin successfully and return accessToken', async () => {
    await request(app.getHttpServer())
      .post(ENDPOINT)
      .send({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      })
      .expect(HttpStatus.OK);
  });

  it('should fail admin login if user is not ADMIN role', async () => {
    const { user } = await registerAndLogin(app, dataSource, {
      email: 'normal-user@gmail.com',
      password: ADMIN_PASSWORD,
      role: UserRole.USER,
      fullName: 'User',
      userName: 'User',
      phoneNumber: '0911111111',
      agreedTerms: true,
      isBusiness: false,
    });

    await request(app.getHttpServer())
      .post(ENDPOINT)
      .send({
        email: user.email,
        password: ADMIN_PASSWORD,
      })
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('should fail admin login with wrong email', async () => {
    await request(app.getHttpServer())
      .post(ENDPOINT)
      .send({
        email: 'wrong-email@gmail.com',
        password: ADMIN_PASSWORD,
      })
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('should fail admin login with wrong password', async () => {
    await request(app.getHttpServer())
      .post(ENDPOINT)
      .send({
        email: ADMIN_EMAIL,
        password: 'WrongPassword!',
      })
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('should not allow ADMIN login via /auth/login (should be unauthorized)', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      })
      .expect(HttpStatus.UNAUTHORIZED);
  });
});
