import { HttpStatus, INestApplication } from '@nestjs/common';

import * as request from 'supertest';

import { DataSource } from 'typeorm';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { UpdateUserRequestDto } from 'src/users/dto/updateUserRequest.dto';
import { createRating } from 'src/helpers/utils/createRating.helper';
import { userErrorMessages } from 'src/users/user.error';

describe('UserController (e2e)', () => {
  const BASE_URL = '/users';
  let app: INestApplication;
  let dataSource: DataSource;
  let testUser = null;
  let userAccessToken: string;
  let adminAccessToken: string;

  const payload: UpdateUserRequestDto = {
    userName: 'string update',
    fullName: 'string update',
    phoneNumber: '09199999999',
    avatar: 'string',
  };

  const testContext = setupTestApp(app, dataSource, ['user', 'refresh_token']);

  beforeEach(() => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    const userData = mockupRegisterAndLoginData(1, UserRole.USER)[0];
    testUser = await registerAndLogin(app, dataSource, userData);

    const adminData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;

    const ratingRes = await createRating(app, dataSource, 3);

    userAccessToken = ratingRes.userAccessTokens[0];
  });

  describe('user/:id (POST)', () => {
    it('should update successfully', async () => {
      await request(app.getHttpServer())
        .patch(`${BASE_URL}/${testUser.user.id}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('userName', payload.userName);
      expect(res.body).toHaveProperty('fullName', payload.fullName);
    });

    it('should return a 400 if phone number invalid', async () => {
      const payloadUpdate: UpdateUserRequestDto = {
        userName: 'string update',
        fullName: 'string update',
        phoneNumber: '0919999999999999',
        avatar: 'string',
      };

      const res = await request(app.getHttpServer())
        .patch(`${BASE_URL}/${testUser.user.id}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payloadUpdate)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        userErrorMessages.INVALID_PHONE_NUMBER,
      );
    });

    it('should 403 if not authorized to update', async () => {
      const userId = 999;
      await request(app.getHttpServer())
        .patch(`${BASE_URL}/${userId}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should return OK if phone number belongs to the login person', async () => {
      const payload: UpdateUserRequestDto = {
        userName: 'string update',
        fullName: 'string update',
        phoneNumber: testUser.user.phoneNumber,
        avatar: 'string',
      };
      await request(app.getHttpServer())
        .patch(`${BASE_URL}/${testUser.user.id}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });
  });

  it('should return 409 if phone number not belong to the login person', async () => {
    const userData = mockupRegisterAndLoginData(1, UserRole.USER)[0];
    const testUser1 = await registerAndLogin(app, dataSource, userData);

    const payload: UpdateUserRequestDto = {
      userName: 'string update',
      fullName: 'string update',
      phoneNumber: testUser1.user.phoneNumber,
      avatar: 'string',
    };
    await request(app.getHttpServer())
      .patch(`${BASE_URL}/${testUser.user.id}`)
      .set('Authorization', `Bearer ${testUser.accessToken}`)
      .send(payload)
      .expect(HttpStatus.CONFLICT);
  });

  describe('user/ratings (GET)', () => {
    it('should return ratings submitted by the current user', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/ratings?limit=5&page=1`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body.items.length).toBeGreaterThan(0);
    });

    it('should return empty list if user has not submitted any ratings', async () => {
      const newUser = await registerAndLogin(app, dataSource);
      const newAccessToken = newUser.accessToken;

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/ratings?limit=5&page=1`)
        .set('Authorization', `Bearer ${newAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBe(0);
    });
  });

  describe('admin/users (GET)', () => {
    it('should return all users with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get(`/admin${BASE_URL}?limit=2&page=1`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
    });
  });

  describe('admin/users (PUT)', () => {
    it('should deactivate successfully', async () => {
      await request(app.getHttpServer())
        .put(`/admin${BASE_URL}/${testUser.user.id}/deactivate`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);
    });
  });
});
