import { INestApplication, HttpStatus } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { CreateRatingRequestDto } from 'src/ratings/dto/createRatingRequest.dto';
import { UserRole } from 'src/users/types/user.type';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { createRating } from 'src/helpers/utils/createRating.helper';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { UpdateRatingRequestDto } from 'src/ratings/dto/updateRatingRequest.dto';
import { faker } from '@faker-js/faker';

describe('RatingsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let accessToken: string;
  let agencyId: number;
  let consultationRequestId: number;
  let adminAccessToken: string;
  let ratingId: number;
  let userAccessToken: string;
  let agencyAccessToken: string;

  const BASE_URL = '/ratings';

  const testContext = setupTestApp(app, dataSource, ['rating']);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    const userData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const adminData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = '${UserRole.ADMIN}' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;

    const agencyRes = await createInfoAgencyWithUser(app, dataSource);
    agencyId = agencyRes.agency.id;

    const user = await registerAndLogin(app, dataSource, userData[0]);
    accessToken = user.accessToken;

    const consultationRequest = await createConsultationRequest(
      app,
      dataSource,
      accessToken,
      agencyId,
    );

    consultationRequestId = consultationRequest.body.items[0].id;

    await dataSource.query(
      `UPDATE public.consultation_request SET status = '${ConsultationRequestStatus.FINISHED}' WHERE id = $1`,
      [consultationRequestId],
    );

    const {
      userAccessTokens,
      ids,
      agencyAccessToken: ratingAgencyAccessToken,
    } = await createRating(app, dataSource, 5);

    userAccessToken = userAccessTokens[0];
    agencyAccessToken = ratingAgencyAccessToken;
    ratingId = ids[0];
  });

  describe('/ratings (GET)', () => {
    it('should return all ratings with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get(`/admin${BASE_URL}?limit=2&page=1`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);

      const firstItem = res.body.items[0];
      expect(firstItem).toHaveProperty('star');
      expect(firstItem).toHaveProperty('comment');
      expect(firstItem).toHaveProperty('user');
      expect(firstItem).toHaveProperty('consultationRequest');
    });

    it('should return empty list if there is no rating', async () => {
      await dataSource.getRepository('rating').clear();

      const res = await request(app.getHttpServer())
        .get(`/admin${BASE_URL}?limit=10&page=1`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items).toHaveLength(0);
    });
  });

  describe('/ratings (POST)', () => {
    it('should create a rating successfully', () => {
      const payload: CreateRatingRequestDto = {
        star: 4,
        comment: 'Very good service',
        agencyId,
        consultationRequestId,
      };

      return request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('should fail if user already rated this agency', async () => {
      const payload: CreateRatingRequestDto = {
        star: 5,
        comment: 'First rating',
        agencyId,
        consultationRequestId,
      };

      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      return request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 404 if agency not found', () => {
      const payload: CreateRatingRequestDto = {
        star: 5,
        comment: 'Invalid agency',
        agencyId: 999999,
        consultationRequestId,
      };

      return request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should return 404 if consultationRequest not found', () => {
      const payload: CreateRatingRequestDto = {
        star: 3,
        comment: 'Missing consultation',
        agencyId,
        consultationRequestId: 999999,
      };

      return request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should return 400 if star is out of range', () => {
      const payload = {
        star: 7,
        comment: 'Invalid star',
        agencyId,
        consultationRequestId,
      };

      return request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/admin/ratings/:id/approve (PATCH)', () => {
    it('should toggle rating public status successfully', async () => {
      const rating = await dataSource.getRepository('rating').findOne({
        where: {},
      });

      expect(rating).toBeDefined();

      const prevStatus = rating!.isPublic;

      await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/${rating!.id}/approve`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const updated = await dataSource.getRepository('rating').findOneBy({
        id: rating!.id,
      });

      expect(updated).toBeDefined();
      expect(updated!.isPublic).toBe(!prevStatus);
    });

    it('should return 404 if rating not found', async () => {
      await request(app.getHttpServer())
        .patch(`/admin${BASE_URL}/999999/approve`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('/rating/:id (PUT)', () => {
    it('should update reply content with agency successfully', async () => {
      const payload: UpdateRatingRequestDto = {
        content: faker.lorem.sentence(),
      };

      await request(app.getHttpServer())
        .put(BASE_URL + `/${ratingId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should update reply content with user successfully', async () => {
      const payload: UpdateRatingRequestDto = {
        content: faker.lorem.sentence(),
      };

      await request(app.getHttpServer())
        .put(BASE_URL + `/${ratingId}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should return 404 if rating not found', async () => {
      const payload: UpdateRatingRequestDto = {
        content: faker.lorem.sentence(),
      };

      await request(app.getHttpServer())
        .put(BASE_URL + `/${ratingId + 99}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should return 403 if user is not the author', async () => {
      const payload: UpdateRatingRequestDto = {
        content: faker.lorem.sentence(),
      };

      await request(app.getHttpServer())
        .put(BASE_URL + `/${ratingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
