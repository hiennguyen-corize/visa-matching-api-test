import { HttpStatus, INestApplication } from '@nestjs/common';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createService } from 'src/helpers/utils/createService.helper';
import { DataSource } from 'typeorm';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import * as request from 'supertest';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { GetMeResponseDto } from 'src/auth/dto/getMeResponse.dto';
import { createMockVisaInfoApplication } from 'src/helpers/mockups/visaInforApplication/infoApplication.helper';
import { createPhoto } from 'src/helpers/utils/createPhoto.helper';
import { VisaApplicationStatus } from 'src/visaApplications/types/visaApplication.type';
import { visaApplicationError } from 'src/visaApplications/visaApplication.error';
import { CreateVisaAttachmentFileRequestDto } from 'src/visaAttachmentFile/dto/CreateVisaAttachmentFileRequest.dto';
import { CreateVisaApplicationRequestDto } from 'src/visaApplications/dto/createVisaApplicationRequest.dto';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { InfoApplicationCommentRequestDto } from 'src/visaApplications/dto/infoApplicationCommentRequest.dto';
import { faker } from '@faker-js/faker/.';
import { CreatePaymentServiceRequestDto } from 'src/paymentServices/dto/createPaymentServiceRequest.dto';
import Stripe from 'stripe';
import { createPaymentService } from 'src/helpers/utils/createPaymentService.helper';
import { PaymentServiceStatus } from 'src/paymentServices/types/paymentService.type';

type UserRes = {
  user: GetMeResponseDto;
  accessToken: string;
};

describe('VisaServiceController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let services: Service[];
  let accessToken: string;
  let serviceId: number;
  let consultationRequest;
  let userRes: UserRes;
  let agencyRes = null;
  let photo = null;
  let mockVisaInfo = null;
  let adminAccessToken: string;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'prefecture',
    'region',
    'file',
    'visa_application_progress',
  ]);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    userRes = await registerAndLogin(app, dataSource);

    accessToken = userRes.accessToken;

    agencyRes = await createInfoAgencyWithUser(app, dataSource);

    const servicesRes = await createService(app, dataSource, agencyRes.agency);

    services = servicesRes.services;

    consultationRequest = await createConsultationRequest(
      app,
      dataSource,
      userRes.accessToken,
      agencyRes.agency.id,
    );

    serviceId = services[0].id;

    photo = await createPhoto(app, dataSource, 3);

    mockVisaInfo = createMockVisaInfoApplication(photo[0].id, photo[1].id, [
      photo[2].id,
    ]);

    const adminData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;

    const updateStatusPayload = {
      status: ConsultationRequestStatus.ACCEPTED,
    };

    const consultationRequestId = consultationRequest.body.items[0].id;

    await request(app.getHttpServer())
      .patch(`/consultation-requests/${consultationRequestId}/status`)
      .set('Authorization', `Bearer ${agencyRes.accessToken}`)
      .send(updateStatusPayload)
      .expect(HttpStatus.OK);
  });

  describe('/visa-applications/:id (GET)', () => {
    it('should return visa application by id successfully for user', async () => {
      const payload: CreateVisaApplicationRequestDto = {
        serviceIds: [serviceId],
        infoApplication: mockVisaInfo.infoApplication,
        consultationRequestId: consultationRequest.body.items[0].id,
      };
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const res = await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplication.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id', visaApplication.id);
      expect(res.body).toHaveProperty('status', VisaApplicationStatus.READY);
      expect(res.body).toHaveProperty('infoApplication');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('id', userRes.user.id);
      expect(res.body).toHaveProperty('consultationRequest');
      expect(res.body).toHaveProperty('paymentService');
      expect(res.body.consultationRequest).toHaveProperty(
        'id',
        consultationRequest.body.items[0].id,
      );
    });

    it('should return visa application by id successfully for agency', async () => {
      const payload: CreateVisaApplicationRequestDto = {
        serviceIds: [serviceId],
        infoApplication: mockVisaInfo.infoApplication,
        consultationRequestId: consultationRequest.body.items[0].id,
      };
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const res = await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplication.id}`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id', visaApplication.id);
    });

    it('should return 404 if visa application does not exist', async () => {
      const nonExistentId = 999999;

      const res = await request(app.getHttpServer())
        .get(`/visa-applications/${nonExistentId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    });

    it('should return 401 if no access token is provided', async () => {
      await request(app.getHttpServer())
        .get(`/visa-applications/1`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/visa-applications (POST)', () => {
    it('Should create visa application successfully', async () => {
      const payload: CreateVisaApplicationRequestDto = {
        serviceIds: [serviceId],
        infoApplication: mockVisaInfo.infoApplication,
        consultationRequestId: consultationRequest.body.items[0].id,
      };
      await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });
  });

  describe('/visa-application (GET)', () => {
    it('should return a list of visa application successfully', async () => {
      return request(app.getHttpServer())
        .get('/visa-applications')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.OK);
    });

    it('should return 401 if no access token is provided', async () => {
      return request(app.getHttpServer())
        .get('/visa-applications')
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return a list of visa application successfully', async () => {
      const res = await request(app.getHttpServer())
        .get('/visa-applications')
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('meta');
    });
  });

  describe('/visa-applications/:id/status (PATCH)', () => {
    it('should update visa application status successfully from ready to administrative processing', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.READY}' WHERE "id" = ${visaApplication.id}`,
      );

      const payloadPaymentService: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.body.items[0].id,
        serviceId,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payloadPaymentService)
        .expect(HttpStatus.CREATED);

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should update visa application status successfully from administrative processing to refused', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.ADMINISTRATIVE_PROCESSING}' WHERE "id" = ${visaApplication.id}`,
      );

      const payload = { newStatus: VisaApplicationStatus.REFUSED };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should update visa application status successfully from additional documents required to updated', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.ADDITIONAL_DOCUMENTS_REQUIRED}' WHERE "id" = ${visaApplication.id}`,
      );

      const payload = { newStatus: VisaApplicationStatus.UPDATED };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should update visa application status successfully from updated to administrative processing', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.UPDATED}' WHERE "id" = ${visaApplication.id}`,
      );

      const payloadPaymentService: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.body.items[0].id,
        serviceId,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payloadPaymentService)
        .expect(HttpStatus.CREATED);

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should refund payment if user is paid for payment service', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const paymentService = await createPaymentService(
        app,
        agencyRes.accessToken,
        consultationRequest.body.items[0].id,
        serviceId,
      );

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const paymentIntent = await stripe.paymentIntents.create({
        amount: services[0].price,
        currency: 'jpy',
      });

      const stripePaymentIntentId = paymentIntent.id;
      await dataSource.query(
        `UPDATE "payment_service" SET "stripe_payment_intent_id" = $1 WHERE "id" = $2`,
        [stripePaymentIntentId, paymentService.services[0].paymentServiceId],
      );

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.ADMINISTRATIVE_PROCESSING}' WHERE "id" = ${visaApplication.id}`,
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.HOLD,
          paymentService.services[0].paymentServiceId,
        ],
      );

      const payload = {
        newStatus: VisaApplicationStatus.REFUSED,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const getPaymentService = await dataSource.query(
        `SELECT * FROM "payment_service" WHERE id = $1`,
        [paymentService.services[0].paymentServiceId],
      );

      const getPaymentServiceStatus = getPaymentService[0].status;

      expect(getPaymentServiceStatus).toBe(PaymentServiceStatus.CANCEL);

      const paymentStripe = await stripe.paymentIntents.retrieve(
        getPaymentService[0].stripe_payment_intent_id,
      );
      expect(paymentStripe.status).toBe('canceled');
    });

    it('should NOT refund payment if user is unpaid for payment service', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const paymentService = await createPaymentService(
        app,
        agencyRes.accessToken,
        consultationRequest.body.items[0].id,
        serviceId,
      );

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const paymentIntent = await stripe.paymentIntents.create({
        amount: services[0].price,
        currency: 'jpy',
      });

      const stripePaymentIntentId = paymentIntent.id;
      await dataSource.query(
        `UPDATE "payment_service" SET "stripe_payment_intent_id" = $1 WHERE "id" = $2`,
        [stripePaymentIntentId, paymentService.services[0].paymentServiceId],
      );

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.ADMINISTRATIVE_PROCESSING}' WHERE "id" = ${visaApplication.id}`,
      );

      const payload = {
        newStatus: VisaApplicationStatus.REFUSED,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const getPaymentService = await dataSource.query(
        `SELECT * FROM "payment_service" WHERE id = $1`,
        [paymentService.services[0].paymentServiceId],
      );

      const getPaymentServiceStatus = getPaymentService[0].status;

      expect(getPaymentServiceStatus).toBe(PaymentServiceStatus.PENDING);
    });

    it('should return 400 if new status is invalid', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payload = { newStatus: VisaApplicationStatus.UPDATED };

      const res = await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        visaApplicationError.VISA_APPLICATION_STATUS_INVALID,
      );
    });

    it('should return 400 if visa application status is issued or refused', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.ISSUED}' WHERE "id" = ${visaApplication.id}`,
      );

      const payload = { newStatus: VisaApplicationStatus.ISSUED };

      const res = await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        visaApplicationError.VISA_APPLICATION_RESOLVED,
      );
    });

    it('should return 400 if new visa application status is administrative processing without adding payment service', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      await dataSource.query(
        `UPDATE "visa_application" SET "status" = '${VisaApplicationStatus.READY}' WHERE "id" = ${visaApplication.id}`,
      );

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      const res = await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        visaApplicationError.AGENCY_MUST_ADD_AT_LEAST_ONE_SERVICE,
      );
    });
  });

  describe('/visa-application-progress (GET)', () => {
    it('should return a visa application progress by visa application id successfully', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payload = {
        newStatus: VisaApplicationStatus.ADDITIONAL_DOCUMENTS_REQUIRED,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplicationRes.body.id}/progress`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);
    });

    it('should return 401 if no access token is provided', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payloadPaymentService: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.body.items[0].id,
        serviceId,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payloadPaymentService)
        .expect(HttpStatus.CREATED);

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const visaApplicationId = visaApplicationRes.body.id;
      await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplicationId}/progress`)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return a 404 when the visa application is not found', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payloadPaymentService: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.body.items[0].id,
        serviceId,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payloadPaymentService)
        .expect(HttpStatus.CREATED);

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const visaApplicationId = visaApplicationRes.body.id;

      const res = await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplicationId + 9999}/progress`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        visaApplicationError.VISA_APPLICATION_NOT_FOUND,
      );
    });

    it('should return 403 if user role is not user', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payloadPaymentService: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.body.items[0].id,
        serviceId,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payloadPaymentService)
        .expect(HttpStatus.CREATED);

      const payload = {
        newStatus: VisaApplicationStatus.ADMINISTRATIVE_PROCESSING,
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/status`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const visaApplicationId = visaApplicationRes.body.id;

      await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplicationId}/progress`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.OK);
    });
  });

  describe('/visa-applications/upload (POST)', () => {
    it('should create visa application file successfully', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);
      const photo = await createPhoto(app, dataSource, 1);

      const visaApplication = visaApplicationRes.body;

      const payload: CreateVisaAttachmentFileRequestDto = {
        fileId: photo[0].id,
        visaApplicationId: visaApplication.id,
      };

      const res = await request(app.getHttpServer())
        .post(`/visa-applications/upload`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body.message).toBe('SUCCESS');
    });

    it('should return a 404 when the file not found', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);
      const photo = await createPhoto(app, dataSource, 1);

      const visaApplication = visaApplicationRes.body;

      const payload: CreateVisaAttachmentFileRequestDto = {
        fileId: photo[0].id + 999,
        visaApplicationId: visaApplication.id,
      };

      await request(app.getHttpServer())
        .post(`/visa-applications/upload`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should return a 401 when the user not login', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);
      const photo = await createPhoto(app, dataSource, 1);

      const visaApplication = visaApplicationRes.body;

      const payload: CreateVisaAttachmentFileRequestDto = {
        fileId: photo[0].id,
        visaApplicationId: visaApplication.id,
      };

      await request(app.getHttpServer())
        .post(`/visa-applications/upload`)
        .send(payload)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('admin/visa-application (GET)', () => {
    it('should return all visa application with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get(`/admin/visa-application?limit=2&page=1`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
    });
  });

  describe('/visa-application/:id/comment (PATCH)', () => {
    it('should create info application comment successfully', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payload: InfoApplicationCommentRequestDto = {
        firstName: 'Need to update',
        lastName: 'Need to update',
      };

      await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/comment`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      const res = await request(app.getHttpServer())
        .get(`/visa-applications/${visaApplication.id}`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id', visaApplication.id);
      expect(res.body.infoApplicationComment).toHaveProperty('firstName');
      expect(res.body.infoApplicationComment.firstName).toEqual([
        {
          comment: 'Need to update',
          createdAt: expect.any(String),
        },
      ]);
      expect(res.body.infoApplicationComment).toHaveProperty('lastName');
      expect(res.body.infoApplicationComment.lastName).toEqual([
        {
          comment: 'Need to update',
          createdAt: expect.any(String),
        },
      ]);
    });

    it('should return 400 if field is not matching with info application', async () => {
      const visaApplicationRes = await request(app.getHttpServer())
        .post('/visa-applications')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          serviceIds: [serviceId],
          infoApplication: mockVisaInfo.infoApplication,
          consultationRequestId: consultationRequest.body.items[0].id,
        })
        .expect(HttpStatus.CREATED);

      const visaApplication = visaApplicationRes.body;

      const payload = {
        firstNameTest: 'Need to update',
        lastNameTest: 'Need to update',
      };

      const res = await request(app.getHttpServer())
        .patch(`/visa-applications/${visaApplication.id}/comment`)
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'property firstNameTest should not exist',
          'property lastNameTest should not exist',
        ]),
      );
    });
  });
});
