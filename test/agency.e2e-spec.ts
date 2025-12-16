import { HttpStatus, INestApplication } from '@nestjs/common';

import * as request from 'supertest';

import { Agency } from 'src/agency/entities/agency.entity';

import { DataSource } from 'typeorm';
import { Sort } from 'src/agency/types/sortAgency';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import {
  createAdminAndLogin,
  registerAndLogin,
} from 'src/helpers/test/auth.helper';
import { createRating } from 'src/helpers/utils/createRating.helper';
import { createVisaApplication } from 'src/helpers/utils/createVisaApplication.helper';
import { GetReportOverviewDto } from 'src/agency/dto/getReportOverview.dto';
import { agencyErrorMessages } from 'src/agency/agency.error';
import { generateFakeVietnamPhoneNumber } from 'src/helpers/mockups/users/mockupUsers.helper';
import { createSupporter } from 'src/helpers/utils/createSupporter.helper';

describe('AgenciesController (e2e)', () => {
  const BASE_URL = '/agencies';
  let app: INestApplication;
  let dataSource: DataSource;
  let agency1: Agency = null;
  let accessToken: string;
  let userAccessToken: string;
  let agencyRating: Agency;
  let adminAccessToken: string;
  let agency;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'refresh_token',
    'prefecture',
    'region',
    'file',
    'visa_application_progress',
    'supporter',
  ]);

  beforeEach(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;

    const userRes = await registerAndLogin(app, dataSource);
    userAccessToken = userRes.accessToken;

    agency1 = (await createInfoAgencyWithUser(app, dataSource)).agency;
    agency = await createInfoAgencyWithUser(app, dataSource);

    accessToken = agency.accessToken;

    const ratingRes = await createRating(app, dataSource, 3);

    agencyRating = ratingRes.agency;

    await createVisaApplication(
      app,
      dataSource,
      userRes.accessToken,
      accessToken,
      agency.agency.id,
    );

    const res = await createAdminAndLogin(app, dataSource);

    adminAccessToken = res.accessToken;
  });

  describe(`${BASE_URL} (GET)`, () => {
    it('should return list of agencies', async () => {
      const query = {
        limit: 10,
        page: 1,
      };

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}`)
        .query(query)
        .expect(HttpStatus.OK);

      expect(res.body.items).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });

    it('should return list of agencies by sort time', async () => {
      const query = {
        sort: Sort.TIME_DESC,
      };

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}`)
        .query(query)
        .expect(HttpStatus.OK);

      expect(res.body.items).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });

    it('should return list of agencies filtered by username', async () => {
      const query = {
        searchName: 'agency',
      };

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}`)
        .query(query)
        .expect(HttpStatus.OK);

      expect(res.body.items).toBeDefined();
      expect(res.body.meta).toBeDefined();

      for (const agency of res.body.items) {
        expect(agency.user.userName.toLowerCase()).toContain(
          query.searchName.toLowerCase(),
        );
      }
    });

    it('should throw bad request if limit is invalid', async () => {
      const query = {
        limit: -1,
      };

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}`)
        .query(query)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain('limit must not be less than 1');
    });

    it('should throw bad request if page is invalid', async () => {
      const query = {
        page: -1,
      };

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}`)
        .query(query)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain('page must not be less than 1');
    });
  });

  describe(`${BASE_URL}/:id (GET)`, () => {
    it('should return an agency', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${agency1.id}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.password).toBeUndefined();
    });

    it('should throw status not found if agency not found', async () => {
      const notFoundAgencyId = 9999;

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${notFoundAgencyId}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain('AGENCY_NOT_FOUND');
    });
  });

  describe('/agencies/supporters (GET)', () => {
    beforeEach(async () => {
      await createSupporter(app, dataSource, agency.agency, accessToken);

      await createSupporter(app, dataSource, agency.agency, accessToken);
    });

    it('should return supporter list (default pagination)', async () => {
      await request(app.getHttpServer())
        .get(`/agencies/supporters`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);
    });

    it('should paginate supporters', async () => {
      await request(app.getHttpServer())
        .get(`/agencies/supporters`)
        .set('Authorization', `Bearer ${accessToken}`)
        .query({ page: 1, limit: 1 })
        .expect(HttpStatus.OK);
    });

    it('should return 400 when limit is invalid', async () => {
      const res = await request(app.getHttpServer())
        .get(`/agencies/supporters`)
        .set('Authorization', `Bearer ${accessToken}`)
        .query({ limit: -1 })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain('limit must not be less than 1');
    });

    it('should return 400 when page is invalid', async () => {
      const res = await request(app.getHttpServer())
        .get(`/agencies/supporters`)
        .set('Authorization', `Bearer ${accessToken}`)
        .query({ page: -1 })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain('page must not be less than 1');
    });
  });

  describe(`${BASE_URL} (PUT)`, () => {
    it('should update successfully', async () => {
      await request(app.getHttpServer())
        .put(`${BASE_URL}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          company: 'New company name',
          businessNumber: '0123123123',
          address: 'JP',
          bankAccountInfo: '123123',
        })
        .expect(HttpStatus.OK);
    });

    it('should return 400 if phone number is invalid', async () => {
      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          company: 'New company name',
          businessNumber: '0123123123',
          address: 'JP',
          bankAccountInfo: '123123',
          user: {
            phoneNumber: '0919999999999999',
          },
        })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        agencyErrorMessages.INVALID_PHONE_NUMBER,
      );
    });

    it('should return 400 if phone number is exists', async () => {
      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          company: 'New company name',
          businessNumber: '0123123123',
          address: 'JP',
          bankAccountInfo: '123123',
          user: {
            phoneNumber: agency1.user.phoneNumber,
          },
        })
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        agencyErrorMessages.PHONE_NUMBER_EXIST,
      );
    });

    it('should update successfully with phone number', async () => {
      await request(app.getHttpServer())
        .put(`${BASE_URL}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          company: 'New company name',
          businessNumber: '0123123123',
          address: 'JP',
          bankAccountInfo: '123123',
          user: {
            phoneNumber: generateFakeVietnamPhoneNumber(),
          },
        })
        .expect(HttpStatus.OK);
    });

    it('should return 403 if the user is not the owner of the agency', async () => {
      await request(app.getHttpServer())
        .put(`${BASE_URL}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send({
          company: 'New company name',
          businessNumber: '0123123123',
          address: 'JP',
          bankAccountInfo: '123123',
        })
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe(`${BASE_URL}/:id/rating (GET)`, () => {
    it('should return ratings for the given agency', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${agencyRating.id}/ratings?limit=2&page=1`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);

      for (const item of res.body.items) {
        expect(item).toHaveProperty('star');
        expect(item).toHaveProperty('comment');
        expect(item).toHaveProperty('user');
      }
    });

    it('should return empty array if agency has no ratings', async () => {
      const newAgency = await createInfoAgencyWithUser(app, dataSource);

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${newAgency.agency.id}/ratings`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBe(0);
    });
  });

  describe(`${BASE_URL}/report/overview (GET)`, () => {
    it('should get report overview successfully', async () => {
      const query: GetReportOverviewDto = {
        year: 2025,
      };
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/report/overview`)
        .set('Authorization', `Bearer ${accessToken}`)
        .query(query)
        .expect(HttpStatus.OK);

      const result = res.body[0];

      expect(result).toHaveProperty('month', 1);
      expect(result).toHaveProperty('data');

      const data = result.data;

      expect(data).toHaveProperty('totalConsultationRequest', 0);
      expect(data).toHaveProperty('totalVisaApplication', 0);
      expect(data).toHaveProperty('totalVisaApplicationApproved', 0);
      expect(data).toHaveProperty('totalVisaApplicationFailed', 0);
      expect(data).toHaveProperty('totalConsultationRequestCanceled', 0);
      expect(data).toHaveProperty('totalRevenue', 0);
    });

    it('should a 403 if the user is not the owner of the agency', async () => {
      const query: GetReportOverviewDto = {
        year: 2025,
      };
      await request(app.getHttpServer())
        .get(`${BASE_URL}/report/overview`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .query(query)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should a 401 if the user not login', async () => {
      const query: GetReportOverviewDto = {
        year: 2025,
      };
      await request(app.getHttpServer())
        .get(`${BASE_URL}/report/overview`)
        .query(query)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe(`${BASE_URL}/:id/services (GET)`, () => {
    it('should return public services for the given agency', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${agency1.id}/services`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(0);

      for (const service of res.body) {
        expect(service).toHaveProperty('id');
        expect(service).toHaveProperty('name');
        expect(service).toHaveProperty('price');
        expect(service.isPublic).toBe(true);
      }
    });

    it('should return empty array if agency has no public services', async () => {
      const newAgency = await createInfoAgencyWithUser(app, dataSource);

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${newAgency.agency.id}/services`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(0);
    });
  });

  describe('Admin - Get services of agency (e2e)', () => {
    it('should return list of services with meta', async () => {
      return request(app.getHttpServer())
        .get(`/admin/agencies/${agency1.id}/services`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .query({ limit: 10, page: 1 })
        .expect(HttpStatus.OK);
    });

    it('should return 404 if agency not found', async () => {
      await request(app.getHttpServer())
        .get(`/admin/agencies/999999/services`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .query({ limit: 10, page: 1 })
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('Admin - Approve agency (e2e)', () => {
    it('should approve agency successfully', async () => {
      return request(app.getHttpServer())
        .patch(`/admin/agencies/${agency1.id}/approve`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('should return 404 if agency not found', async () => {
      const fakeAgencyId = -111;
      await request(app.getHttpServer())
        .patch(`/admin/agencies/${fakeAgencyId}/approve`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
