import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { supporterErrorMessages } from 'src/supporter/supporter.error';
import { faker } from '@faker-js/faker';
import { generateFakeVietnamPhoneNumber } from 'src/helpers/mockups/users/mockupUsers.helper';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { UserRole } from 'src/users/types/user.type';
import { createSupporter } from 'src/helpers/utils/createSupporter.helper';

describe('SupporterController (e2e)', () => {
  const BASE_URL = '/supporter';
  let app: INestApplication;
  let dataSource: DataSource;
  let agencyAccessToken: string;
  let agencyId: number;
  let userAccessToken: string;
  let consultationRequestId: number;
  let testSupporter; // Shared supporter for GET tests

  const testContext = setupTestApp(app, dataSource, ['user', 'refresh_token']);

  beforeEach(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;

    // Create agency user
    const agencyRes = await createInfoAgencyWithUser(app, dataSource);
    agencyAccessToken = agencyRes.accessToken;
    agencyId = agencyRes.agency.id;

    // Create normal user
    const userRes = await registerAndLogin(app, dataSource);
    userAccessToken = userRes.accessToken;

    // Create a consultation request
    await createConsultationRequest(
      app,
      dataSource,
      userRes.accessToken,
      agencyId,
    );

    // Get the created consultation request ID
    const consultationRequests = await dataSource.query(
      `SELECT id FROM public.consultation_request WHERE agency_id = $1 LIMIT 1`,
      [agencyId],
    );

    if (consultationRequests.length > 0) {
      consultationRequestId = consultationRequests[0].id;
    }

    // Create a supporter for PUT tests
    testSupporter = await createSupporter(
      app,
      dataSource,
      agencyRes.agency,
      agencyAccessToken,
    );
  });

  describe(`${BASE_URL} (POST)`, () => {
    it('should create a supporter successfully with valid data', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber: generateFakeVietnamPhoneNumber(),
        company: faker.company.name(),
        businessNumber: faker.string.numeric(10),
        address: faker.location.streetAddress(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toBeDefined();
    });

    it('should create a supporter with consultation request IDs', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber: generateFakeVietnamPhoneNumber(),
        consultationRequestIds: [consultationRequestId],
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toBeDefined();
    });

    it('should fail if email already exists', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      // Create first supporter
      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      // Try to create second supporter with same email
      const payload2 = {
        ...payload,
        userName: faker.word.words(2),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload2)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.EMAIL_ALREADY_EXISTS,
      );
    });

    it('should fail if phone number already exists', async () => {
      const phoneNumber = generateFakeVietnamPhoneNumber();

      const payload1 = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber,
      };

      // Create first supporter
      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload1)
        .expect(HttpStatus.CREATED);

      // Try to create second supporter with same phone number
      const payload2 = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber,
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload2)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.PHONE_NUMBER_ALREADY_EXISTS,
      );
    });

    it('should fail if phone number is invalid', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber: '123456', // Invalid phone number
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.INVALID_PHONE_NUMBER,
      );
    });

    it('should fail if consultation request IDs are invalid', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        consultationRequestIds: [9999, 8888], // Non-existent IDs
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
      );
    });

    it('should fail if email is missing', async () => {
      const payload = {
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toBeDefined();
    });

    it('should fail if userName is missing', async () => {
      const payload = {
        email: faker.internet.email(),
        fullName: faker.person.fullName(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toBeDefined();
    });

    it('should fail if fullName is missing', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toBeDefined();
    });

    it('should fail if email format is invalid', async () => {
      const payload = {
        email: 'invalid-email',
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.EMAIL_MUST_BE_AN_EMAIL,
      );
    });

    it('should fail if user is not authenticated', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      await request(app.getHttpServer())
        .post(BASE_URL)
        .send(payload)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should fail if user is not an agency', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toBeDefined();
    });

    it('should create supporter without optional fields', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      const res = await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toBeDefined();
    });

    it('should create supporter and verify user and supporter records are created', async () => {
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        phoneNumber: generateFakeVietnamPhoneNumber(),
      };

      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      // Verify user was created
      const user = await dataSource.query(
        `SELECT * FROM public.user WHERE email = $1`,
        [payload.email],
      );

      expect(user).toBeDefined();
      expect(user.length).toBe(1);
      expect(user[0].role).toBe(UserRole.SUPPORTER);

      // Verify supporter was created
      const supporter = await dataSource.query(
        `SELECT * FROM public.supporter WHERE user_id = $1`,
        [user[0].id],
      );

      expect(supporter).toBeDefined();
      expect(supporter.length).toBe(1);
      expect(supporter[0].agency_id).toBe(agencyId);
    });
  });

  describe(`${BASE_URL}/:id (GET)`, () => {
    it('should get supporter by id successfully', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toBeDefined();
      expect(res.body.id).toBe(testSupporter.supporter.id);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe(testSupporter.user.email);
      expect(res.body.user.password).toBeUndefined(); // Password should not be returned
    });

    it('should include consultation supporters in response', async () => {
      // Create a supporter with consultation request
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
        consultationRequestIds: [consultationRequestId],
      };

      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload);

      // Get supporter ID from database
      const [supporter] = await dataSource.query(
        `SELECT * FROM public.supporter WHERE user_id = (SELECT id FROM public.user WHERE email = $1)`,
        [payload.email],
      );

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toBeDefined();
      expect(res.body.consultationSupporters).toBeDefined();
      expect(Array.isArray(res.body.consultationSupporters)).toBe(true);
    });

    it('should fail if supporter not found', async () => {
      const nonExistentId = 99999;

      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${nonExistentId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        supporterErrorMessages.SUPPORTER_NOT_FOUND,
      );
    });

    it('should fail if user is not authenticated', async () => {
      await request(app.getHttpServer())
        .get(`${BASE_URL}/${testSupporter.supporter.id}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe(`${BASE_URL}/:id (PUT)`, () => {
    it('should update supporter successfully with consultation request IDs', async () => {
      const updatePayload = {
        consultationRequestIds: [consultationRequestId],
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.OK);

      expect(res.body).toBeDefined();

      // Verify consultation supporter was created
      const consultationSupporters = await dataSource.query(
        `SELECT * FROM public.consultation_supporter WHERE supporter_id = $1`,
        [testSupporter.supporter.id],
      );

      expect(consultationSupporters.length).toBe(1);
      expect(consultationSupporters[0].consultation_request_id).toBe(
        consultationRequestId,
      );
    });

    it('should fail if supporter not found', async () => {
      const nonExistentId = 99999;
      const updatePayload = {
        consultationRequestIds: [consultationRequestId],
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${nonExistentId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        supporterErrorMessages.SUPPORTER_NOT_FOUND,
      );
    });

    it('should fail if consultation request IDs are invalid', async () => {
      const updatePayload = {
        consultationRequestIds: [9999, 8888], // Non-existent IDs
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        supporterErrorMessages.INVALID_CONSULTATION_REQUEST_IDS,
      );
    });

    it('should fail if consultationRequestIds is not an array', async () => {
      const updatePayload = {
        consultationRequestIds: 'not-an-array',
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toBeDefined();
    });

    it('should fail if consultationRequestIds is missing', async () => {
      const updatePayload = {};

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toBeDefined();
    });

    it('should fail if user is not authenticated', async () => {
      const updatePayload = {
        consultationRequestIds: [consultationRequestId],
      };

      await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .send(updatePayload)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should fail if user is not an agency', async () => {
      const updatePayload = {
        consultationRequestIds: [consultationRequestId],
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toBeDefined();
    });

    it('should return supporter with user role SUPPORTER', async () => {
      const res = await request(app.getHttpServer())
        .get(`${BASE_URL}/${testSupporter.supporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body.user.role).toBe(UserRole.SUPPORTER);
    });
    it('should fail if agency tries to update supporter from another agency', async () => {
      // Create another agency
      const anotherAgency = await createInfoAgencyWithUser(app, dataSource);

      // Create supporter for another agency
      const payload = {
        email: faker.internet.email(),
        userName: faker.word.words(2),
        fullName: faker.person.fullName(),
      };

      await request(app.getHttpServer())
        .post(BASE_URL)
        .set('Authorization', `Bearer ${anotherAgency.accessToken}`)
        .send(payload);

      const [otherSupporter] = await dataSource.query(
        `SELECT * FROM public.supporter WHERE user_id = (SELECT id FROM public.user WHERE email = $1)`,
        [payload.email],
      );

      // Try to update with first agency's token
      const updatePayload = {
        consultationRequestIds: [consultationRequestId],
      };

      const res = await request(app.getHttpServer())
        .put(`${BASE_URL}/${otherSupporter.id}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(updatePayload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        supporterErrorMessages.SUPPORTER_NOT_FOUND,
      );
    });
  });
});
