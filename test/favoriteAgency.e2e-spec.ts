import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';

import { setupTestApp } from 'src/helpers/test/init.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';

describe('AgenciesController (e2e)', () => {
  const BASE_URL = '/favorite-agencies';

  let app: INestApplication;
  let dataSource: DataSource;
  let agencyRes;
  let userRes;

  const testContext = setupTestApp(app, dataSource, ['user', 'refresh_token']);

  beforeEach(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;

    userRes = await registerAndLogin(app, dataSource);

    agencyRes = await createInfoAgencyWithUser(app, dataSource);
  });

  describe('FavoriteAgenciesController (e2e) - Get List', () => {
    it('should return paginated list of favorite agencies', async () => {
      const res = await request(app.getHttpServer())
        .get('/favorite-agencies?page=1&limit=10')
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body).toHaveProperty('meta');
      expect(res.body.meta).toHaveProperty('currentPage', 1);
      expect(res.body.meta).toHaveProperty('itemsPerPage', 10);
    });

    it('should return 401 if user is not logged in', async () => {
      await request(app.getHttpServer())
        .get('/favorite-agencies?page=1&limit=10')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('favorite-agencies (POST)', () => {
    it('should add agency to favorite list successfully', () => {
      return request(app.getHttpServer())
        .post(`${BASE_URL}/${agencyRes.agency.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.CREATED);
    });

    it('should fail to add agency to favorite list if agency tries to like another agency', () => {
      return request(app.getHttpServer())
        .post(`${BASE_URL}/${agencyRes.agency.id}`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should fail to add agency to favorite list if agency is not found', () => {
      return request(app.getHttpServer())
        .post(`${BASE_URL}/1000000`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('favorite-agencies (DELETE)', () => {
    it('should remove agency successfully', async () => {
      await request(app.getHttpServer())
        .post(`${BASE_URL}/${agencyRes.agency.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.CREATED);

      return request(app.getHttpServer())
        .delete(`${BASE_URL}/${agencyRes.agency.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('should fail to remove agency if agency does not exist', () => {
      return request(app.getHttpServer())
        .delete(`${BASE_URL}/${agencyRes.agency.id + 1}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should fail to remove agency if user is unauthorized', () => {
      return request(app.getHttpServer())
        .delete(`${BASE_URL}/${agencyRes.agency.id}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
