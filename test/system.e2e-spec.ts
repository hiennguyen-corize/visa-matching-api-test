import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { CreateSystemRequestDto } from 'src/system/dto/createSystemRequest.dto';
import { AUTO_TRANSFER_DAYS_NAME } from 'src/config/payment.config';
import { UpdateTransferDayRequestDto } from 'src/system/dto/updateSettingRequest.dto';
import { systemError } from 'src/system/system.error';

describe('SystemController (e2e)', () => {
  const BASE_URL = '/system';
  let app: INestApplication;
  let dataSource: DataSource;
  let adminAccessToken: string;
  let userAccessToken: string;

  const testContext = setupTestApp(app, dataSource, ['user', 'system']);

  beforeEach(() => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    const adminData = mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = '${UserRole.ADMIN}' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;

    const userData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const user = await registerAndLogin(app, dataSource, userData[0]);

    userAccessToken = user.accessToken;
  });

  describe('admin/system (PUT)', () => {
    it('should update system successfully', async () => {
      const payload: CreateSystemRequestDto = {
        data: [
          {
            key: 'COMMISSION_RATE',
            value: '0.6',
          },
          {
            key: 'TAX',
            value: '0.1',
          },
        ],
      };

      await request(app.getHttpServer())
        .put(`/admin${BASE_URL}/update`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });
  });

  describe('admin/system (GET)', () => {
    it('should return system successfully ', async () => {
      const payload: CreateSystemRequestDto = {
        data: [
          {
            key: 'COMMISSION_RATE',
            value: '0.6',
          },
          {
            key: 'TAX',
            value: '0.1',
          },
        ],
      };

      await request(app.getHttpServer())
        .put(`/admin${BASE_URL}/update`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      await request(app.getHttpServer())
        .get(`/admin${BASE_URL}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);
    });
  });

  describe('admin/system/settings/auto-transfer-days (PATCH)', () => {
    it('should update auto transfer days successfully', async () => {
      const payload: UpdateTransferDayRequestDto = { days: '7' };

      const res = await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/settings/auto-transfer-days`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('key', AUTO_TRANSFER_DAYS_NAME);
      expect(res.body.value).toBe(payload.days);

      const [setting] = await dataSource.query(
        `SELECT * FROM system WHERE key = $1`,
        [AUTO_TRANSFER_DAYS_NAME],
      );
      expect(setting).toBeDefined();
      expect(setting.value).toBe(payload.days);
    });

    it('should fail with negative days', async () => {
      const payload: UpdateTransferDayRequestDto = { days: '-1' };

      await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/settings/auto-transfer-days`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail with non-number days', async () => {
      const payload = { days: 'abc' };

      await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/settings/auto-transfer-days`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail with decimal days', async () => {
      const payload: UpdateTransferDayRequestDto = { days: '3.5' };

      await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/settings/auto-transfer-days`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/system/by-keys (GET)', () => {
    const KEY1 = 'COMMISSION_RATE';
    const KEY2 = 'AUTO_TRANSFER_DAYS';
    const VALUE = '0.6';

    beforeEach(async () => {
      await dataSource.query(`
        INSERT INTO public.system (key, value)
        VALUES ('${KEY1}', '${VALUE}');`);

      await dataSource.query(`
        INSERT INTO public.system (key, value)
        VALUES ('${KEY2}', '${VALUE}');`);
    });

    it('should return system value by key successfully if not login and key is not private', async () => {
      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=${KEY1},${KEY2}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeLessThanOrEqual(2);
    });

    it('should return system value by key successfully if login as a user and key is not private', async () => {
      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=${KEY1},${KEY2}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeLessThanOrEqual(2);
    });

    it('should return 404 if system key not found', async () => {
      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=NOT_EXIST_KEY`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(systemError.SYSTEM_KEY_NOT_FOUND);
    });

    it('should return 404 if missing some keys', async () => {
      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=NOT_EXIST_KEY,${KEY1}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(systemError.MISSING_SOME_KEYS);
    });

    it('should return system value by key successfully if login as an admin and key is private', async () => {
      await dataSource.query(
        `UPDATE "system" SET "is_private" = $1 WHERE "key" = $2`,
        [true, KEY1],
      );

      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=${KEY1},${KEY2}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeLessThanOrEqual(2);
    });

    it('should return 403 if not login and key is private', async () => {
      await dataSource.query(
        `UPDATE "system" SET "is_private" = $1 WHERE "key" = $2`,
        [true, KEY1],
      );

      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=${KEY1},${KEY2}`)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(systemError.NOT_AUTHORIZED);
    });

    it('should return 403 if not login as a user and key is private', async () => {
      await dataSource.query(
        `UPDATE "system" SET "is_private" = $1 WHERE "key" = $2`,
        [true, KEY1],
      );

      const res = await request(app.getHttpServer())
        .get(`/system/by-keys?queryKeys=${KEY1},${KEY2}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(systemError.NOT_AUTHORIZED);
    });
  });
});
