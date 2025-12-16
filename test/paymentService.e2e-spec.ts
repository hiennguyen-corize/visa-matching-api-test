import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { DataSource } from 'typeorm';

import { Service } from 'src/visaServices/entities/visaService.entity';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createService } from 'src/helpers/utils/createService.helper';
import { loginUser, registerAndLogin } from 'src/helpers/test/auth.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { paymentServicesErrorMessages } from 'src/paymentServices/paymentServices.error';
import { consultationRequestsErrorMessages } from 'src/consultationRequests/consultationRequests.error';
import {
  createPaymentService,
  createPaymentServiceFullInfo,
  createVisaApplication,
} from 'src/helpers/utils/createPaymentService.helper';
import { ConsultationRequest } from 'src/consultationRequests/entities/consultationRequest.entity';
import { CreatePaymentServiceResponseDto } from 'src/paymentServices/dto/createPaymentServiceResponse.dto';
import {
  PaymentServiceStatus,
  PriceBreakdown,
} from 'src/paymentServices/types/paymentService.type';
import { CreatePaymentServiceRequestDto } from 'src/paymentServices/dto/createPaymentServiceRequest.dto';
import { UpdatePaymentServiceRequestDto } from 'src/paymentServices/dto/updatePaymentService.dto';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { paymentsErrorMessages } from 'src/payments/payments.error';
import Stripe from 'stripe';
import { faker } from '@faker-js/faker';
import { CreateUserRequestDto } from 'src/users/dto/createUserRequest.dto';
import * as dayjs from 'dayjs';
import { formatMailContent, mailContent } from 'src/config/mail.config';
import { UpdatePaymentServiceStatusRequestDto } from 'src/paymentServices/dto/updatePaymentServiceStatus.dto';
import { createAdmin } from 'src/helpers/utils/createAdmin.helper';
import { GetPriceBreakdownRequestDto } from 'src/paymentServices/dto/getPriceBreakdownRequest';
import { createSystem } from 'src/helpers/utils/createSystem.helper';

describe('PaymentServicesController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'prefecture',
    'region',
  ]);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  describe('/payment-services (POST)', () => {
    let services: Service[];
    let accessToken: string;
    const password = '12345678';
    let consultationRequest = null;
    let userRes = null;

    beforeEach(async () => {
      const res = await createService(app, dataSource);

      services = res.services;

      const agencyRes = await loginUser(
        app,
        services[0].agency.user.email,
        password,
      );

      accessToken = agencyRes.accessToken;

      userRes = await registerAndLogin(app, dataSource);
      const consultationRequestRes = await createConsultationRequest(
        app,
        dataSource,
        userRes.accessToken,
        services[0].agency.id,
      );

      consultationRequest = consultationRequestRes.body.items[0];
    });

    it('should return 201 if payment service create successfully', async () => {
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        note: 'note test',
        dueDate: faker.date.future({ years: 1 }),
      };

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userRes.accessToken,
        consultationRequest.id,
      );

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('consultationId');
      expect(res.body).toHaveProperty('agencyId');
      expect(res.body).toHaveProperty('totalAmount');
      expect(Array.isArray(res.body.services)).toBe(true);
      expect(res.body.services[0]).toHaveProperty('paymentServiceId');
    });

    it('should return 201 if payment service with fixed price create successfully', async () => {
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        note: 'note test',
        fixedPrice: 199,
        dueDate: faker.date.future({ years: 1 }),
      };

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userRes.accessToken,
        consultationRequest.id,
      );

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('consultationId');
      expect(res.body).toHaveProperty('agencyId');
      expect(res.body).toHaveProperty('totalAmount');
      expect(Array.isArray(res.body.services)).toBe(true);
      expect(res.body.services[0]).toHaveProperty('paymentServiceId');
      expect(res.body.services[0]).toHaveProperty('fixedPrice');
      expect(res.body.services[0].fixedPrice).toEqual(payload.fixedPrice);
    });

    it('should return 400 if due date is not in the future', async () => {
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        dueDate: faker.date.past(),
      };

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.DATE_NOT_IN_FUTURE,
      );
    });

    it('should return 409 if consultation service existed', async () => {
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        note: 'note test',
        fixedPrice: 199,
        dueDate: faker.date.future({ years: 1 }),
      };

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userRes.accessToken,
        consultationRequest.id,
      );

      await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CONFLICT);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
      );
    });

    it('should return 404 if agency not authorized', async () => {
      const agencyRes1 = await createInfoAgencyWithUser(app, dataSource);
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        note: 'note test',
        fixedPrice: 199,
        dueDate: faker.date.future({ years: 1 }),
      };

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${agencyRes1.accessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        consultationRequestsErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });

    it('should return 400 if consultation request not accepted', async () => {
      const payload: CreatePaymentServiceRequestDto = {
        consultationId: consultationRequest.id,
        serviceId: services[0].id,
        note: 'note test',
        fixedPrice: 199,
        dueDate: faker.date.future({ years: 1 }),
      };
      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);
      expect(res.body.message).toContain(
        paymentServicesErrorMessages.REQUEST_NOT_ACCEPTED,
      );
    });

    it('should return 400 if missing required field', async () => {
      const payload = {};

      const res = await request(app.getHttpServer())
        .post('/payment-services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'consultationId must be a number conforming to the specified constraints',
          'consultationId should not be empty',
          'serviceId must be a number conforming to the specified constraints',
          'serviceId should not be empty',
        ]),
      );
    });
  });

  describe('/payment-services/:id (DELETE)', () => {
    let services: Service[];
    let paymentServiceRes: CreatePaymentServiceResponseDto;
    let agencyAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      agencyAccessToken = agencyRes.accessToken;

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      services = servicesRes.services;

      const res = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userRes.accessToken,
        agencyRes,
        services[0].id,
      );

      paymentServiceRes = res.paymentService;
    });

    it('should return 200 if remove payment service successfully', async () => {
      const res1 = await request(app.getHttpServer())
        .delete(
          `/payment-services/${paymentServiceRes.services[0].paymentServiceId}`,
        )
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res1.body).toHaveProperty('services');
      expect(res1.body).toHaveProperty('totalAmount');
    });

    it('should return 400 if payment service is not pending status', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.COMPLETED,
          paymentServiceRes.services[0].paymentServiceId,
        ],
      );

      const res1 = await request(app.getHttpServer())
        .delete(
          `/payment-services/${paymentServiceRes.services[0].paymentServiceId}`,
        )
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res1.body.message).toContain(
        paymentServicesErrorMessages.FAILED_TO_REMOVE_PAYMENT_SERVICE,
      );
    });

    it('should return 403 if user remove payment service', async () => {
      const newAgency = await createInfoAgencyWithUser(app, dataSource);

      const res1 = await request(app.getHttpServer())
        .delete(
          `/payment-services/${paymentServiceRes.services[0].paymentServiceId}`,
        )
        .set('Authorization', `Bearer ${newAgency.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);

      expect(res1.body.message).toContain(
        paymentServicesErrorMessages.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });

    it('should return 403 if another agency remove payment service', async () => {
      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      await request(app.getHttpServer())
        .delete(
          `/payment-services/${paymentServiceRes.services[0].paymentServiceId}`,
        )
        .set('Authorization', `Bearer ${agencyRes.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/payment-services/consultation:id (GET)', () => {
    let consultationRequest: ConsultationRequest;
    let services: Service[];

    let userAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);

      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      services = servicesRes.services;

      const res = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userRes.accessToken,
        agencyRes,
        services[0].id,
      );

      consultationRequest = res.consultationRequest;
    });

    it('should payment service successfully', async () => {
      const res = await request(app.getHttpServer())
        .get(`/payment-services/consultation/${consultationRequest.id}`)
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('services');
      expect(res.body).toHaveProperty('totalAmount');
      expect(res.body.totalAmount).toBeGreaterThan(0);
    });

    it('should return 401 if user not login', async () => {
      await request(app.getHttpServer())
        .get(`/payment-services/consultation/${consultationRequest.id}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/payment-services/:id (PUT)', () => {
    let paymentService: CreatePaymentServiceResponseDto;

    let consultationRequest: ConsultationRequest;
    let services: Service[];

    let userAccessToken: string;
    let agencyAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);

      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);
      agencyAccessToken = agencyRes.accessToken;

      const consultationRequestRes = await createConsultationRequest(
        app,
        dataSource,
        userAccessToken,
        agencyRes.agency.id,
      );

      consultationRequest = consultationRequestRes.body.items[0];

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userAccessToken,
        consultationRequest.id,
      );

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      services = servicesRes.services;

      paymentService = await createPaymentService(
        app,
        agencyRes.accessToken,
        consultationRequest.id,
        services[0].id,
      );
    });

    it('should update payment service successfully', async () => {
      const payload = {
        serviceId: services[1].id,
      };

      await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should return 409 if consultation service existed', async () => {
      const payload = {
        serviceId: services[1].id,
      };

      await createPaymentService(
        app,
        agencyAccessToken,
        consultationRequest.id,
        services[1].id,
      );

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.CONFLICT);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.CONSULTATION_SERVICE_ALREADY_EXISTED,
      );
    });

    it('should update payment service with fixed price successfully', async () => {
      const payload: UpdatePaymentServiceRequestDto = {
        serviceId: services[1].id,
        fixedPrice: 100,
      };

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('consultationId');
      expect(res.body).toHaveProperty('agencyId');
      expect(res.body).toHaveProperty('totalAmount');
      expect(Array.isArray(res.body.services)).toBe(true);
      expect(res.body.services[0]).toHaveProperty('paymentServiceId');
      expect(res.body.services[0]).toHaveProperty('fixedPrice');
      expect(res.body.services[0].fixedPrice).toEqual(payload.fixedPrice);
    });

    it('should update payment service with due date successfully', async () => {
      const payload: UpdatePaymentServiceRequestDto = {
        serviceId: services[0].id,
        dueDate: faker.date.future({ years: 1 }),
      };

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('consultationId');
      expect(res.body).toHaveProperty('agencyId');
      expect(res.body).toHaveProperty('totalAmount');
      expect(Array.isArray(res.body.services)).toBe(true);
      expect(res.body.services[0]).toHaveProperty('paymentServiceId');
      expect(res.body.services[0]).toHaveProperty('dueDate');
      expect(res.body.services[0].dueDate).toEqual(
        payload.dueDate.toISOString(),
      );
    });

    it('should return 400 if due date is not in the future', async () => {
      const payload: UpdatePaymentServiceRequestDto = {
        serviceId: services[1].id,
        dueDate: faker.date.past(),
      };

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.DATE_NOT_IN_FUTURE,
      );
    });

    it('should return 400 if user has made the payment', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.HOLD,
          paymentService.services[0].paymentServiceId,
        ],
      );

      const payload: UpdatePaymentServiceRequestDto = {
        serviceId: services[1].id,
      };

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.USER_HAS_MADE_PAYMENT,
      );
    });

    it('should return 400 if missing required field', async () => {
      const payload = {
        fixedPrice: 100,
      };

      const res = await request(app.getHttpServer())
        .put(`/payment-services/${paymentService.services[0].paymentServiceId}`)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'serviceId must be a number conforming to the specified constraints',
          'serviceId should not be empty',
        ]),
      );
    });
  });

  describe('/payment/refunds (POST)', () => {
    let paymentService: CreatePaymentServiceResponseDto;

    let consultationRequest: ConsultationRequest;
    let services: Service[];

    let userAccessToken: string;

    let testAdmin = null;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);

      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      const consultationRequestRes = await createConsultationRequest(
        app,
        dataSource,
        userAccessToken,
        agencyRes.agency.id,
      );

      consultationRequest = consultationRequestRes.body.items[0];

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userAccessToken,
        consultationRequest.id,
      );

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      services = servicesRes.services;

      paymentService = await createPaymentService(
        app,
        agencyRes.accessToken,
        consultationRequest.id,
        services[0].id,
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
      const adminData = mockupRegisterAndLoginData(1, UserRole.USER);
      testAdmin = await registerAndLogin(app, dataSource, adminData[0]);
      await dataSource.query(
        `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
        [testAdmin.user.id],
      );
    });

    it('should cancel a held payment and update status to CANCEL', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.HOLD,
          paymentService.services[0].paymentServiceId,
        ],
      );
      const payload = {
        paymentServiceId: paymentService.services[0].paymentServiceId,
      };

      await request(app.getHttpServer())
        .post(`/payment/refunds`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('should throw NotFoundException if payment not found', async () => {
      const payload = {
        paymentServiceId: 9999,
      };

      const res = await request(app.getHttpServer())
        .post(`/payment/refunds`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.PAYMENT_SERVICE_NOT_FOUND,
      );
    });

    it('should throw BadRequestException if payment is not on HOLD', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.PENDING,
          paymentService.services[0].paymentServiceId,
        ],
      );
      const payload = {
        paymentServiceId: paymentService.services[0].paymentServiceId,
      };
      const res = await request(app.getHttpServer())
        .post(`/payment/refunds`)
        .set('Authorization', `Bearer ${testAdmin.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentsErrorMessages.INVALID_REFUND_AMOUNT,
      );
    });

    it('should return 403 when missing token', async () => {
      const payload = {
        paymentServiceId: paymentService.services[0].paymentServiceId,
      };
      await request(app.getHttpServer())
        .post(`/payment/refunds`)
        .send(payload)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/payment-services/send-mail-remind (POST)', () => {
    let services: Service[];

    let userAccessToken1: string;
    let userAccessToken2: string;

    let paymentServiceRes1 = null;
    let paymentServiceRes2 = null;

    beforeEach(async () => {
      const userRes1 = await registerAndLogin(app, dataSource);
      userAccessToken1 = userRes1.accessToken;

      const userData2: CreateUserRequestDto = mockupRegisterAndLoginData(
        1,
        UserRole.USER,
      )[0];
      const userRes2 = await registerAndLogin(app, dataSource, userData2);
      userAccessToken2 = userRes2.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );
      services = servicesRes.services;

      paymentServiceRes1 = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken1,
        agencyRes,
        services[0].id,
      );

      paymentServiceRes2 = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken2,
        agencyRes,
        services[0].id,
      );
    });

    it('should send mail remind successfully', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "due_date" = $1 WHERE "id" = $2`,
        [
          dayjs().subtract(1, 'day'),
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "due_date" = $1 WHERE "id" = $2`,
        [
          dayjs().add(1, 'day'),
          paymentServiceRes2.paymentService.services[0].paymentServiceId,
        ],
      );

      const res = await request(app.getHttpServer())
        .post(`/payment-services/send-mail-remind`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toEqual(2);
      expect(res.body[0]).toHaveProperty('id');
      expect(res.body[0]).toHaveProperty('email');
      expect(res.body[0]).toHaveProperty('content');
      expect(res.body[0]).toHaveProperty('visaApplicationId');
    });

    it('should send mail to remind expired payment service successfully', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "due_date" = $1 WHERE "id" = $2`,
        [
          dayjs().subtract(1, 'day'),
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      const res = await request(app.getHttpServer())
        .post(`/payment-services/send-mail-remind`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toEqual(1);
      expect(res.body[0]).toHaveProperty('content');
      expect(res.body[0].content).toContain(
        formatMailContent(mailContent.remindPaymentServiceExpired, {
          serviceName: services[0].name,
        }),
      );
    });

    it('should send mail to remind payment service due today successfully', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "due_date" = $1 WHERE "id" = $2`,
        [
          new Date(),
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      const res = await request(app.getHttpServer())
        .post(`/payment-services/send-mail-remind`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toEqual(1);
      expect(res.body[0]).toHaveProperty('content');
      expect(res.body[0].content).toContain(
        formatMailContent(mailContent.remindPaymentServiceToday, {
          serviceName: services[0].name,
        }),
      );
    });

    it('should send mail to remind payment service due tomorrow successfully', async () => {
      await dataSource.query(
        `UPDATE "payment_service" SET "due_date" = $1 WHERE "id" = $2`,
        [
          dayjs().add(1, 'day'),
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      const res = await request(app.getHttpServer())
        .post(`/payment-services/send-mail-remind`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toEqual(1);
      expect(res.body[0]).toHaveProperty('content');
      expect(res.body[0].content).toContain(
        formatMailContent(mailContent.remindPaymentServiceOneDayLeft, {
          serviceName: services[0].name,
        }),
      );
    });
  });

  describe('/payment/auto-transfer-to-agency (POST)', () => {
    let services: Service[];
    let userAccessToken1: string;
    let userAccessToken2: string;
    let paymentServiceRes1 = null;
    let paymentServiceRes2 = null;
    let consultationRequest1: ConsultationRequest;
    let consultationRequest2: ConsultationRequest;

    beforeEach(async () => {
      const userRes1 = await registerAndLogin(app, dataSource);
      userAccessToken1 = userRes1.accessToken;

      const userData2: CreateUserRequestDto = mockupRegisterAndLoginData(
        1,
        UserRole.USER,
      )[0];
      const userRes2 = await registerAndLogin(app, dataSource, userData2);
      userAccessToken2 = userRes2.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );
      services = servicesRes.services;

      paymentServiceRes1 = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken1,
        agencyRes,
        services[0].id,
      );
      consultationRequest1 = paymentServiceRes1.consultationRequest;

      paymentServiceRes2 = await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken2,
        agencyRes,
        services[0].id,
      );
      consultationRequest2 = paymentServiceRes2.consultationRequest;

      await dataSource.query(
        `INSERT INTO "system" ("key", "value") VALUES ($1, $2)
         ON CONFLICT ("key") DO UPDATE SET "value" = $2`,
        ['AUTO_TRANSFER_DAYS', '7'],
      );
    });

    it('should auto transfer payments successfully', async () => {
      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1, "updated_at" = $2 WHERE "id" = $3`,
        [
          ConsultationRequestStatus.COMPLETED,
          dayjs().subtract(8, 'day').toDate(),
          consultationRequest1.id,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1, "stripe_payment_intent_id" = $2 WHERE "id" = $3`,
        [
          PaymentServiceStatus.HOLD,
          'pi_test_payment_intent_1',
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      await request(app.getHttpServer())
        .post(`/payment/auto-transfer-to-agency`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);
    });

    it('should skip consultation if not enough days have passed', async () => {
      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1, "updated_at" = $2 WHERE "id" = $3`,
        [
          ConsultationRequestStatus.COMPLETED,
          dayjs().subtract(5, 'day').toDate(),
          consultationRequest1.id,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1, "stripe_payment_intent_id" = $2 WHERE "id" = $3`,
        [
          PaymentServiceStatus.HOLD,
          'pi_test_payment_intent_2',
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      await request(app.getHttpServer())
        .post(`/payment/auto-transfer-to-agency`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      const paymentServiceAfter = await dataSource.query(
        `SELECT * FROM "payment_service" WHERE "id" = $1`,
        [paymentServiceRes1.paymentService.services[0].paymentServiceId],
      );

      expect(paymentServiceAfter[0].status).toEqual(PaymentServiceStatus.HOLD);
    });

    it('should skip consultation if no HOLD payment services', async () => {
      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1, "updated_at" = $2 WHERE "id" = $3`,
        [
          ConsultationRequestStatus.COMPLETED,
          dayjs().subtract(10, 'day').toDate(),
          consultationRequest1.id,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.PENDING,
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      await request(app.getHttpServer())
        .post(`/payment/auto-transfer-to-agency`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);

      const paymentServiceAfter = await dataSource.query(
        `SELECT * FROM "payment_service" WHERE "id" = $1`,
        [paymentServiceRes1.paymentService.services[0].paymentServiceId],
      );

      expect(paymentServiceAfter[0].status).toEqual(
        PaymentServiceStatus.PENDING,
      );
    });

    it('should process multiple consultations with HOLD payments', async () => {
      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1, "updated_at" = $2 WHERE "id" = $3`,
        [
          ConsultationRequestStatus.COMPLETED,
          dayjs().subtract(8, 'day').toDate(),
          consultationRequest1.id,
        ],
      );

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1, "updated_at" = $2 WHERE "id" = $3`,
        [
          ConsultationRequestStatus.COMPLETED,
          dayjs().subtract(10, 'day').toDate(),
          consultationRequest2.id,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1, "stripe_payment_intent_id" = $2 WHERE "id" = $3`,
        [
          PaymentServiceStatus.HOLD,
          'pi_test_payment_intent_3',
          paymentServiceRes1.paymentService.services[0].paymentServiceId,
        ],
      );

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1, "stripe_payment_intent_id" = $2 WHERE "id" = $3`,
        [
          PaymentServiceStatus.HOLD,
          'pi_test_payment_intent_4',
          paymentServiceRes2.paymentService.services[0].paymentServiceId,
        ],
      );

      await request(app.getHttpServer())
        .post(`/payment/auto-transfer-to-agency`)
        .set('x-api-key', process.env.TEST_API_KEY)
        .expect(HttpStatus.CREATED);
    });

    it('should return 401 when missing API key', async () => {
      await request(app.getHttpServer())
        .post(`/payment/auto-transfer-to-agency`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/payment-services/:id/status (PUT)', () => {
    let paymentService: CreatePaymentServiceResponseDto;

    let consultationRequest: ConsultationRequest;
    let services: Service[];

    let userAccessToken: string;
    let agencyAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);

      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);
      agencyAccessToken = agencyRes.accessToken;

      const consultationRequestRes = await createConsultationRequest(
        app,
        dataSource,
        userAccessToken,
        agencyRes.agency.id,
      );

      consultationRequest = consultationRequestRes.body.items[0];

      await dataSource.query(
        `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
        [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
      );

      await createVisaApplication(
        app,
        dataSource,
        userAccessToken,
        consultationRequest.id,
      );

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      services = servicesRes.services;

      paymentService = await createPaymentService(
        app,
        agencyRes.accessToken,
        consultationRequest.id,
        services[0].id,
      );
    });

    it('should update payment service status successfully', async () => {
      const payload: UpdatePaymentServiceStatusRequestDto = {
        status: PaymentServiceStatus.REJECTED,
        rejectReason: faker.string.alpha(10),
      };

      await request(app.getHttpServer())
        .put(
          `/payment-services/${paymentService.services[0].paymentServiceId}/status`,
        )
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should return 403 if login with agency', async () => {
      const payload: UpdatePaymentServiceStatusRequestDto = {
        status: PaymentServiceStatus.REJECTED,
        rejectReason: faker.string.alpha(10),
      };

      await request(app.getHttpServer())
        .put(
          `/payment-services/${paymentService.services[0].paymentServiceId}/status`,
        )
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should return a 400 if status difference rejected', async () => {
      const payload: UpdatePaymentServiceStatusRequestDto = {
        status: PaymentServiceStatus.COMPLETED,
        rejectReason: faker.string.alpha(10),
      };

      const res = await request(app.getHttpServer())
        .put(
          `/payment-services/${paymentService.services[0].paymentServiceId}/status`,
        )
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.INVALID_STATUS,
      );
    });

    it('should return a 404 if payment service not found', async () => {
      const payload: UpdatePaymentServiceStatusRequestDto = {
        status: PaymentServiceStatus.REJECTED,
        rejectReason: faker.string.alpha(10),
      };

      const res = await request(app.getHttpServer())
        .put(
          `/payment-services/${paymentService.services[0].paymentServiceId + 9999}/status`,
        )
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.PAYMENT_SERVICE_NOT_FOUND,
      );
    });

    it('should return a 400 if payment service has status difference pending', async () => {
      const payload: UpdatePaymentServiceStatusRequestDto = {
        status: PaymentServiceStatus.REJECTED,
        rejectReason: faker.string.alpha(10),
      };

      await dataSource.query(
        `UPDATE "payment_service" SET "status" = $1 WHERE "id" = $2`,
        [
          PaymentServiceStatus.HOLD,
          paymentService.services[0].paymentServiceId,
        ],
      );

      const res = await request(app.getHttpServer())
        .put(
          `/payment-services/${paymentService.services[0].paymentServiceId}/status`,
        )
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        paymentServicesErrorMessages.USER_HAS_MADE_PAYMENT,
      );
    });
  });

  describe('/payment-services (GET)', () => {
    let userAccessToken: string;
    let agencyAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);
      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);
      agencyAccessToken = agencyRes.accessToken;

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken,
        agencyRes,
        servicesRes.services[0].id,
      );
    });

    it('should return paginated payment services for user', async () => {
      const res = await request(app.getHttpServer())
        .get('/payment-services')
        .query({ page: 1, limit: 10 })
        .set('Authorization', `Bearer ${userAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body).toHaveProperty('meta');
      expect(res.body.meta).toHaveProperty('totalItems');
      expect(res.body.items[0]).toHaveProperty('priceBreakdown');
    });

    it('should return paginated payment services for agency', async () => {
      const res = await request(app.getHttpServer())
        .get('/payment-services')
        .query({ page: 1, limit: 5 })
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body).toHaveProperty('meta');
    });

    it('should return 401 if token is missing', async () => {
      await request(app.getHttpServer())
        .get('/payment-services')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/admin/payment-services (GET)', () => {
    let userAccessToken: string;
    let agencyAccessToken: string;
    let adminAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);
      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);
      agencyAccessToken = agencyRes.accessToken;

      const adminRes = await createAdmin(app, dataSource);
      adminAccessToken = adminRes.accessToken;

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken,
        agencyRes,
        servicesRes.services[0].id,
      );

      await createSystem(app, dataSource);
    });

    it('should return paginated payment services for admin', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/payment-services')
        .query({ page: 1, limit: 10 })
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body).toHaveProperty('meta');
      expect(res.body.meta).toHaveProperty('totalItems');
      expect(res.body.items[0]).toHaveProperty('priceBreakdown');
    });

    it('should return 403 if user is not an admin', async () => {
      await request(app.getHttpServer())
        .get('/admin/payment-services')
        .query({ page: 1, limit: 5 })
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should return 401 if token is missing', async () => {
      await request(app.getHttpServer())
        .get('/admin/payment-services')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/payment-services/price-breakdown (GET)', () => {
    let userAccessToken: string;
    let agencyAccessToken: string;

    beforeEach(async () => {
      const userRes = await registerAndLogin(app, dataSource);
      userAccessToken = userRes.accessToken;

      const agencyRes = await createInfoAgencyWithUser(app, dataSource);
      agencyAccessToken = agencyRes.accessToken;

      const servicesRes = await createService(
        app,
        dataSource,
        agencyRes.agency,
      );

      await createPaymentServiceFullInfo(
        app,
        dataSource,
        userAccessToken,
        agencyRes,
        servicesRes.services[0].id,
      );
    });

    it('should return paginated payment services for admin', async () => {
      const payload: GetPriceBreakdownRequestDto = {
        price: 100,
      };

      const res = await request(app.getHttpServer())
        .get('/payment-services/price-breakdown')
        .query(payload)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.OK);

      const data: PriceBreakdown = {
        systemFeeRate: 10,
        systemFee: 10,
        stripeFee: 2.9,
        stripeFeeRate: 2.9,
        stripeFixedFee: 0.3,
        agencyRevenue: 86.8,
        userCharge: 100,
      };

      expect(res.body).toBeDefined();
      expect(typeof res.body).toBe('object');

      expect(res.body.systemFeeRate).toBe(data.systemFeeRate);
      expect(res.body.userCharge).toBe(data.userCharge);

      expect(res.body.systemFee).toBe(data.systemFee);
      expect(res.body.stripeFeeRate).toBe(data.stripeFeeRate);
      expect(res.body.stripeFee).toBe(data.stripeFee);
      expect(res.body.stripeFixedFee).toBe(data.stripeFixedFee);
      expect(res.body.agencyRevenue).toBe(data.agencyRevenue);
    });

    it('should return 401 if token is missing', async () => {
      await request(app.getHttpServer())
        .get('/payment-services/price-breakdown')
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 if price is smaller than 0', async () => {
      const payload: GetPriceBreakdownRequestDto = {
        price: -100,
      };

      const res = await request(app.getHttpServer())
        .get('/payment-services/price-breakdown')
        .query(payload)
        .set('Authorization', `Bearer ${agencyAccessToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining(['price must not be less than 0']),
      );
    });
  });
});
