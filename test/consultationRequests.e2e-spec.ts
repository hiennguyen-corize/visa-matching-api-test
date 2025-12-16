import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { UserRole } from 'src/users/types/user.type';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createVisaType } from 'src/helpers/utils/createVisaType.helper';
import { faker } from '@faker-js/faker';
import { consultationRequestsErrorMessages } from 'src/consultationRequests/consultationRequests.error';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { CheckListExample } from 'src/consultationRequests/consultationRequest.mock';

async function completeAllRequests(dataSource) {
  await dataSource.query(
    `UPDATE consultation_request SET status = 'COMPLETED'`,
  );
}

async function completeRequest(dataSource, id: string) {
  await dataSource.query(
    `UPDATE consultation_request SET status = 'COMPLETED' WHERE id = $1`,
    [id],
  );
}

describe('ConsultationRequestsService (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const testContext = setupTestApp(app, dataSource, [
    'refresh_token',
    'notification',
    'user',
  ]);

  let testUser = null;
  let testAgency = null;
  let testVisaType: VisaType[];

  let payload = null;
  let adminAccessToken: string;

  beforeEach(() => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    const userData: CreateUserRequestDto = mockupRegisterAndLoginData(
      1,
      UserRole.USER,
    )[0];

    testUser = await registerAndLogin(app, dataSource, userData);

    testAgency = await createInfoAgencyWithUser(app, dataSource);

    testVisaType = await createVisaType(dataSource, 1);

    payload = {
      agencyId: testAgency.agency.id,
      visaType: testVisaType[0].id,
      fullName: 'John Doe',
      location: 'Vietnam',
      hasPassport: true,
      travelDate: faker.date.future({ years: 1 }).toISOString().split('T')[0],
      note: 'Test note',
    };

    const adminData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/consultation-requests (GET)', () => {
    beforeEach(async () => {
      await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );
    });

    it('should return paginated consultation requests', async () => {
      const response = await request(app.getHttpServer())
        .get('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .query({ page: 1, limit: 10 })
        .expect(HttpStatus.OK);

      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.items)).toBe(true);

      const firstItem = response.body.items[0];

      expect(firstItem).toHaveProperty('id');
      expect(firstItem).toHaveProperty('fullName');
      expect(firstItem).toHaveProperty('location');
      expect(firstItem).toHaveProperty('hasPassport');
      expect(firstItem).toHaveProperty('travelDate');
      expect(firstItem).toHaveProperty('note');
      expect(firstItem).toHaveProperty('status');
      expect(firstItem).toHaveProperty('createdAt');
      expect(firstItem).toHaveProperty('updatedAt');
    });

    it('should filter results by search keyword (user fullname)', async () => {
      await completeAllRequests(dataSource);

      const r1 = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );
      const id1 = r1.body.items[0].id;

      await completeRequest(dataSource, id1);

      const r2 = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );
      const id2 = r2.body.items[0].id;

      await dataSource.query(
        `UPDATE consultation_request SET full_name = 'Alice Wonderland' WHERE id = $1`,
        [id1],
      );
      await dataSource.query(
        `UPDATE consultation_request SET full_name = 'Bob Marley' WHERE id = $1`,
        [id2],
      );

      const response = await request(app.getHttpServer())
        .get('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .query({ search: 'Alice' })
        .expect(HttpStatus.OK);

      expect(response.body.items.length).toBe(1);
      expect(response.body.items[0].fullName).toBe('Alice Wonderland');
    });

    it('should filter results by search keyword (location)', async () => {
      await completeAllRequests(dataSource);

      const res = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );

      const id = res.body.items[0].id;

      await dataSource.query(
        `UPDATE consultation_request SET location = 'Da Nang City' WHERE id = $1`,
        [id],
      );

      const response = await request(app.getHttpServer())
        .get('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .query({ search: 'Da Nang' })
        .expect(HttpStatus.OK);

      expect(response.body.items.length).toBe(1);
      expect(response.body.items[0].location).toBe('Da Nang City');
    });

    it('should trim whitespace before applying search filter', async () => {
      await completeAllRequests(dataSource);

      const res = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );

      const id = res.body.items[0].id;

      await dataSource.query(
        `UPDATE consultation_request SET full_name = 'Alice Trim Test' WHERE id = $1`,
        [id],
      );

      const response = await request(app.getHttpServer())
        .get('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .query({ search: '   Alice   ' })
        .expect(HttpStatus.OK);

      expect(response.body.items.length).toBe(1);
      expect(response.body.items[0].fullName).toBe('Alice Trim Test');
    });

    it('should sort results by createdAt ASC', async () => {
      await completeAllRequests(dataSource);

      const r1 = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );
      const id1 = r1.body.items[0].id;

      await completeRequest(dataSource, id1);

      await new Promise((resolve) => setTimeout(resolve, 30));

      await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        testAgency.agency.id,
      );

      const res = await request(app.getHttpServer())
        .get('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .query({ sortBy: 'createdAt', sortOrder: 'ASC' })
        .expect(HttpStatus.OK);

      const items = res.body.items;

      expect(new Date(items[0].createdAt).getTime()).toBeLessThan(
        new Date(items[1].createdAt).getTime(),
      );
    });
  });

  describe('POST /consultation-requests', () => {
    it('should create a new consultation request successfully', async () => {
      await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('should fail if checkList has invalid structure', async () => {
      const invalidPayload = {
        ...payload,
        checkList: [
          {
            typeGroup: 'work routes',
          },
        ],
      };

      return request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(invalidPayload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail if request with pending or accepted status exists', async () => {
      await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const request2 = {
        agencyId: testAgency.agency.id,
        visaType: testVisaType[0].id,
        fullName: 'John Doe',
        location: 'Hanoi',
        hasPassport: false,
        travelDate: faker.date.future({ years: 1 }).toISOString().split('T')[0],
        note: 'Test note',
      };

      const response = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(request2)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toContain(
        consultationRequestsErrorMessages.PENDING_OR_ACCEPTED_REQUEST,
      );
    });

    it('should fail if visaType does not exist', async () => {
      const fakeVisaType = -9999;
      const payload = {
        agencyId: testAgency.agency.id,
        visaType: fakeVisaType,
        fullName: 'John Doe',
        location: 'Hanoi',
        hasPassport: true,
        travelDate: faker.date.future({ years: 1 }).toISOString().split('T')[0],
        note: 'Test note',
      };

      const response = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toContain(
        consultationRequestsErrorMessages.VISA_TYPE_NOT_FOUND,
      );
    });

    it('should fail if agency does not exist', async () => {
      const fakeAgencyId = -9999;
      const payload = {
        agencyId: fakeAgencyId,
        visaType: testVisaType[0].id,
        fullName: 'John Doe',
        location: 'Hanoi',
        hasPassport: true,
        travelDate: faker.date.future({ years: 1 }).toISOString().split('T')[0],
        note: 'Test note',
      };

      const response = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toContain(
        consultationRequestsErrorMessages.AGENCY_NOT_FOUND,
      );
    });

    it('should fail if travel date is not in the future', async () => {
      const payload = {
        agencyId: testAgency.agency.id,
        visaType: testVisaType[0].id,
        fullName: 'John Doe',
        location: 'Vietnam',
        hasPassport: true,
        travelDate: '2025-01-31',
        note: 'Test note',
      };

      const response = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toContain(
        consultationRequestsErrorMessages.NOT_DATE_IN_FUTURE,
      );
    });

    it('should fail if request with rejected or cancelled status exists', async () => {
      const request1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = '${ConsultationRequestStatus.REJECTED}' WHERE "id" = ${request1.body.requestId}`,
      );

      const request2 = {
        agencyId: testAgency.agency.id,
        visaType: testVisaType[0].id,
        fullName: 'John Doe',
        location: 'Hanoi',
        hasPassport: true,
        travelDate: faker.date.future({ years: 1 }).toISOString().split('T')[0],
        note: 'Test note',
      };

      await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(request2)
        .expect(HttpStatus.CREATED);
    });
  });

  describe('PATCH /consultation-requests/:id/status', () => {
    it('should update status of consultation successfully with role user', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.CANCELLED,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.OK);
    });

    it('should update status of consultation successfully with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.ACCEPTED,
      };

      const testRequest = await dataSource.query(
        `SELECT * FROM consultation_request WHERE id = $1`,
        [res1.body.requestId],
      );

      const { user_id, agency_id } = testRequest[0];

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.OK);

      await dataSource.query(
        `SELECT * FROM twilio_room WHERE user_id = $1 AND agency_id = $2`,
        [user_id, agency_id],
      );
    }, 20000);

    it('should update reject status of consultation successfully with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.REJECTED,
      };

      const testRequest = await dataSource.query(
        `SELECT * FROM consultation_request WHERE id = $1`,
        [res1.body.requestId],
      );

      const { user_id, agency_id } = testRequest[0];

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.OK);

      await dataSource.query(
        `SELECT * FROM twilio_room WHERE user_id = $1 AND agency_id = $2`,
        [user_id, agency_id],
      );
    }, 20000);

    it('should not update status of consultation with invalid status', async () => {
      const requestId = 1;
      const updateStatusPayload = {
        status: ConsultationRequestStatus.PENDING,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should not update status of consultation with status pending', async () => {
      const requestId = 1;
      const updateStatusPayload = {
        status: ConsultationRequestStatus.PENDING,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_PENDING,
      );
    });

    it('should not update status of consultation when login with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.CANCELLED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.AGENCY_NOT_CANCEL_REQUEST,
      );
    });

    it('should not update status of consultation with status cancelled', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.CANCELLED,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.OK);

      const processingStatus = {
        status: ConsultationRequestStatus.PROCESSING,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(processingStatus)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_REJECTED_OR_CANCELLED,
      );
    });

    it('should not update status of consultation with status less than request status', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.OK);

      const rejectedStatus = {
        status: ConsultationRequestStatus.REJECTED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(rejectedStatus)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.CANNOT_UPDATE_STATUS,
      );
    });

    it('should update status of consultation successfully with status completed when login with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.PROCESSING}' WHERE id = ${res1.body.requestId}`,
      );

      const completeStatus = {
        status: ConsultationRequestStatus.COMPLETED,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(completeStatus)
        .expect(HttpStatus.OK);
    });

    it('should not update status of consultation with status completed when login with role user', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.PROCESSING}' WHERE id = ${res1.body.requestId}`,
      );

      const completeStatus = {
        status: ConsultationRequestStatus.COMPLETED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(completeStatus)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });

    it('should update status of consultation successfully with status finished when login with role user and status completed', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.COMPLETED}' WHERE id = ${res1.body.requestId}`,
      );

      const finishedStatus = {
        status: ConsultationRequestStatus.FINISHED,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(finishedStatus)
        .expect(HttpStatus.OK);
    });

    it('should update status of consultation successfully with status finished when login with role user and status accepted', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.ACCEPTED}' WHERE id = ${res1.body.requestId}`,
      );

      const finishedStatus = {
        status: ConsultationRequestStatus.FINISHED,
      };

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(finishedStatus)
        .expect(HttpStatus.OK);
    });

    it('should not update status of consultation with status finished when login with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.ACCEPTED}' WHERE id = ${res1.body.requestId}`,
      );

      const finishedStatus = {
        status: ConsultationRequestStatus.FINISHED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .send(finishedStatus)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_PROCESSING,
      );
    });

    it('should not update status of consultation with status finished when login with role agency and status processing', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE consultation_request SET status = '${ConsultationRequestStatus.PROCESSING}' WHERE id = ${res1.body.requestId}`,
      );

      const finishedStatus = {
        status: ConsultationRequestStatus.FINISHED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(finishedStatus)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_HAS_ALREADY_BEEN_PROCESSING,
      );
    });

    it('should not update status of consultation with not found request', async () => {
      const requestId = 1;
      const updateStatusPayload = {
        status: ConsultationRequestStatus.ACCEPTED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_NOT_FOUND,
      );
    });

    it('should forbid user role to update status other than cancel', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.ACCEPTED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });

    it('should forbid user to update status of request not belong to them', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const userData2: CreateUserRequestDto = mockupRegisterAndLoginData(
        1,
        UserRole.USER,
      )[0];
      const testUser2 = await registerAndLogin(app, dataSource, userData2);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.ACCEPTED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testUser2.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });

    it('should forbid agency to update status of request not belong to them', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const testAgency2 = await createInfoAgencyWithUser(app, dataSource);

      const updateStatusPayload = {
        status: ConsultationRequestStatus.ACCEPTED,
      };

      const res = await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/status`)
        .set('Authorization', `Bearer ${testAgency2.accessToken}`)
        .send(updateStatusPayload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });
  });

  describe('GET /consultation-requests/:id', () => {
    it('should get detail of consultation successfully with role user', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get(`/consultation-requests/${res1.body.requestId}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('user');
      expect(res.body).toHaveProperty('agency');
      expect(res.body).toHaveProperty('visaType');
    });

    it('should get detail of consultation successfully with role agency', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get(`/consultation-requests/${res1.body.requestId}`)
        .set('Authorization', `Bearer ${testAgency.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('user');
      expect(res.body).toHaveProperty('agency');
      expect(res.body).toHaveProperty('visaType');
    });

    it('should forbid user to get a request not belong to them', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const testUser2 = await registerAndLogin(app, dataSource);

      const res = await request(app.getHttpServer())
        .get(`/consultation-requests/${res1.body.requestId}`)
        .set('Authorization', `Bearer ${testUser2.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });
  });

  describe('GET admin/consultation-requests', () => {
    it('should return all consultation requests with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get(`/admin/consultation-requests?limit=2&page=1`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
    });
  });

  describe('PATCH /consultation-requests/:id/checklist', () => {
    it('should update checklist successfully with role user', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({
          ...payload,
          checkList: CheckListExample,
        })
        .expect(HttpStatus.CREATED);

      const updatedChecklist = [
        {
          typeGroup: 'work routes',
          documentGroups: [
            {
              name: 'Applicants',
              documents: [
                {
                  name: 'Passport',
                  checked: true,
                  options: [
                    { id: '1764061983715', name: 'Test 1', checked: true },
                    { id: '1764061994038', name: 'Test 2', checked: false },
                  ],
                },
              ],
            },
          ],
        },
      ];

      return request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/checklist`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({ checkList: updatedChecklist })
        .expect(HttpStatus.OK);
    });

    it('should fail if checkList has invalid structure on patch', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({
          ...payload,
          checkList: CheckListExample,
        })
        .expect(HttpStatus.CREATED);

      const invalidChecklist = [
        {
          typeGroup: 'work routes',
          documentGroups: [
            {
              name: 'Applicants',
              documents: [
                {
                  name: 'Passport',
                  checked: true,
                  options: [{ name: 'Test 1', checked: true }],
                },
              ],
            },
          ],
        },
      ];

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/checklist`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({ checkList: invalidChecklist })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 404 if request not found', async () => {
      const fakeRequestId = 9999;

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${fakeRequestId}/checklist`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({ checkList: CheckListExample })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should forbid user to update checklist of request not belong to them', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({
          ...payload,
          checkList: CheckListExample,
        })
        .expect(HttpStatus.CREATED);

      const testUser2 = await registerAndLogin(app, dataSource);

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/checklist`)
        .set('Authorization', `Bearer ${testUser2.accessToken}`)
        .send({ checkList: CheckListExample })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should forbid user to update checklist of request not belong to them', async () => {
      const res1 = await request(app.getHttpServer())
        .post('/consultation-requests')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send({
          ...payload,
          checkList: CheckListExample,
        })
        .expect(HttpStatus.CREATED);

      const testUser2 = await registerAndLogin(app, dataSource);

      await request(app.getHttpServer())
        .patch(`/consultation-requests/${res1.body.requestId}/checklist`)
        .set('Authorization', `Bearer ${testUser2.accessToken}`)
        .send({ checkList: CheckListExample })
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
