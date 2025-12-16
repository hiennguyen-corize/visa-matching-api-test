import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { UserRole } from 'src/users/types/user.type';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { CreateComplaintRequestDto } from 'src/complaints/dto/createComplaintRequest.dto';
import { complaintsErrorMessages } from 'src/complaints/complaints.error';
import { consultationRequestsErrorMessages } from 'src/consultationRequests/consultationRequests.error';
import {
  createComplaint,
  getComplaint,
} from 'src/helpers/utils/createComplaint.helper';
import { ComplaintStatus } from 'src/complaints/types/complaint.type';
import { UpdateStatusComplaintRequestDto } from 'src/complaints/dto/updateStatusComplaintRequest.dto';
import { CreateResponseComplaintRequestDto } from 'src/complaints/dto/createResponseComplaintRequest.dto';

describe('ComplaintsService (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const testContext = setupTestApp(app, dataSource, [
    'refresh_token',
    'notification',
    'user',
  ]);

  let testUser = null;
  let testAdmin = null;
  let consultation = null;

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
    const agencyRes = await createInfoAgencyWithUser(app, dataSource);

    const consultationRequest = await createConsultationRequest(
      app,
      dataSource,
      testUser.accessToken,
      agencyRes.agency.id,
    );

    consultation = consultationRequest.body.items[0];

    const adminData = mockupRegisterAndLoginData(1, UserRole.USER);
    testAdmin = await registerAndLogin(app, dataSource, adminData[0]);
    await dataSource.query(
      `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
      [testAdmin.user.id],
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /complaints', () => {
    it('should create a new complaint successfully', async () => {
      const payload: CreateComplaintRequestDto = {
        description: 'Description',
        consultationId: consultation.id,
      };

      await request(app.getHttpServer())
        .post('/complaints')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('should return 400 if create complaint request field is missing', async () => {
      const payload = {
        title: 'Title',
        consultationId: consultation.id,
      };

      const res = await request(app.getHttpServer())
        .post('/complaints')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'description must be a string',
          'description should not be empty',
        ]),
      );
    });

    it('should return 400 if consultation request is not found', async () => {
      const fakeConsultationId = -111;

      const payload: CreateComplaintRequestDto = {
        description: 'Description',
        consultationId: fakeConsultationId,
      };

      const res = await request(app.getHttpServer())
        .post('/complaints')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.REQUEST_NOT_FOUND,
      );
    });

    it('should return 400 if complaint existed', async () => {
      const payload: CreateComplaintRequestDto = {
        description: 'Description',
        consultationId: consultation.id,
      };

      await request(app.getHttpServer())
        .post('/complaints')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .post('/complaints')
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        complaintsErrorMessages.COMPLAINT_HAS_BEEN_EXISTED,
      );
    });
  });

  describe('GET /complaints', () => {
    it('should get list of complaint successfully', async () => {
      await createComplaint(app, consultation.id, testUser.accessToken);

      const res = await request(app.getHttpServer())
        .get('/complaints?limit=10&page=1')
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(1);
      expect(res.body.items[0]).toHaveProperty('id');
      expect(res.body.items[0]).toHaveProperty('consultationRequest');
    });

    it('should get list of complaint that filtered by status successfully', async () => {
      await createComplaint(app, consultation.id, testUser.accessToken);

      const res = await request(app.getHttpServer())
        .get(`/complaints?limit=10&page=1&status=${ComplaintStatus.NEW}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(1);
      expect(res.body.items[0]).toHaveProperty('id');
      expect(res.body.items[0]).toHaveProperty('consultationRequest');
    });
  });

  describe('GET /complaints/:id', () => {
    it('should get detail of complaint successfully', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const res = await request(app.getHttpServer())
        .get(`/complaints/${complaint.id}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('consultationRequest');
    });

    it('should return 404 if complaint is not found', async () => {
      const fakeComplaintId = -111;

      const res = await request(app.getHttpServer())
        .get(`/complaints/${fakeComplaintId}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        complaintsErrorMessages.COMPLAINT_NOT_FOUND,
      );
    });
  });

  describe('GET /complaints/consultation/:consultationId', () => {
    it('should get detail of complaint by consultationId successfully', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const res = await request(app.getHttpServer())
        .get(`/complaints/consultation/${complaint.consultationRequest.id}`)
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('consultationRequest');
    });

    it('should return 404 if complaint is not found', async () => {
      const agencyRes1 = await createInfoAgencyWithUser(app, dataSource);
      const consultationRequest1 = await createConsultationRequest(
        app,
        dataSource,
        testUser.accessToken,
        agencyRes1.agency.id,
      );

      const res = await request(app.getHttpServer())
        .get(
          `/complaints/consultation/${consultationRequest1.body.items[0].id}`,
        )
        .set('Authorization', `Bearer ${testUser.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        complaintsErrorMessages.COMPLAINT_NOT_FOUND,
      );
    });
  });

  describe('PATCH /complaints/:id/status', () => {
    it('should update status of complaint to IN_PROGRESS successfully', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload: UpdateStatusComplaintRequestDto = {
        status: ComplaintStatus.IN_PROGRESS,
      };

      await request(app.getHttpServer())
        .patch(`/complaints/${complaint.id}/status`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const res = await request(app.getHttpServer())
        .get(`/complaints/${complaint.id}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body.status).toContain(ComplaintStatus.IN_PROGRESS);
    });

    it('should update status of complaint to RESOLVED successfully', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload: UpdateStatusComplaintRequestDto = {
        status: ComplaintStatus.RESOLVED,
      };

      await request(app.getHttpServer())
        .patch(`/complaints/${complaint.id}/status`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const res = await request(app.getHttpServer())
        .get(`/complaints/${complaint.id}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body.status).toContain(ComplaintStatus.RESOLVED);
    });

    it('should update status of complaint to CLOSED successfully', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload: UpdateStatusComplaintRequestDto = {
        status: ComplaintStatus.CLOSED,
      };

      await request(app.getHttpServer())
        .patch(`/complaints/${complaint.id}/status`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const res = await request(app.getHttpServer())
        .get(`/complaints/${complaint.id}`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body.status).toContain(ComplaintStatus.CLOSED);
    });

    it('should return 400 if status is not valid', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload = {
        status: 'test_status',
      };

      const res = await request(app.getHttpServer())
        .patch(`/complaints/${complaint.id}/status`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        'status must be one of the following values: NEW, IN_PROGRESS, RESOLVED, CLOSED',
      );
    });

    it('should return 400 if new status is the same with complaint status', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload: UpdateStatusComplaintRequestDto = {
        status: ComplaintStatus.NEW,
      };

      const res = await request(app.getHttpServer())
        .patch(`/complaints/${complaint.id}/status`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        complaintsErrorMessages.UPDATED_THE_SAME_STATUS,
      );
    });
  });

  describe('POST /complaints/send-response', () => {
    it('should send response of complaint to user successfully by admin', async () => {
      const complaint = await getComplaint(
        app,
        consultation.id,
        testUser.accessToken,
        testAdmin.accessToken,
      );

      const payload: CreateResponseComplaintRequestDto = {
        description: 'This is description',
      };

      await request(app.getHttpServer())
        .post(`/complaints/${complaint.id}/send-response`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });
  });
});
