import { faker } from '@faker-js/faker';
import { HttpStatus, INestApplication } from '@nestjs/common';
import { CreatePaymentServiceRequestDto } from 'src/paymentServices/dto/createPaymentServiceRequest.dto';

import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { createConsultationRequest } from './createConsultationRequest.helper';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';
import { createPhoto } from './createPhoto.helper';
import { createMockVisaInfoApplication } from '../mockups/visaInforApplication/infoApplication.helper';
import { Agency } from 'src/agency/entities/agency.entity';

export async function createPaymentService(
  app: INestApplication,
  userAccessToken: string,
  consultationId: number,
  serviceId: number,
) {
  const payload: CreatePaymentServiceRequestDto = {
    consultationId: consultationId,
    serviceId: serviceId,
    note: 'Test note',
    dueDate: faker.date.future({ years: 1 }),
  };

  const res = await request(app.getHttpServer())
    .post('/payment-services')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send(payload)
    .expect(HttpStatus.CREATED);

  return res.body;
}

export async function createPaymentServiceFullInfo(
  app: INestApplication,
  dataSource: DataSource,
  userAccessToken: string,
  agencyRes: { agency: Agency; accessToken: string },
  serviceId: number,
) {
  const consultationRequestRes = await createConsultationRequest(
    app,
    dataSource,
    userAccessToken,
    agencyRes.agency.id,
  );
  const consultationRequest = consultationRequestRes.body.items[0];

  await dataSource.query(
    `UPDATE "consultation_request" SET "status" = $1 WHERE "id" = $2`,
    [ConsultationRequestStatus.ACCEPTED, consultationRequest.id],
  );

  const photos = await createPhoto(app, dataSource, 3);
  if (photos.length < 3) {
    throw new Error('Not enough photos created');
  }

  const mockVisaInfo = createMockVisaInfoApplication(
    photos[0].id,
    photos[1].id,
    [photos[2].id],
  );

  const visaApplicationRes = await request(app.getHttpServer())
    .post('/visa-applications')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send({
      infoApplication: mockVisaInfo.infoApplication,
      consultationRequestId: consultationRequest.id,
    });

  const paymentService = await createPaymentService(
    app,
    agencyRes.accessToken,
    consultationRequest.id,
    serviceId,
  );

  return {
    consultationRequest,
    visaApplication: visaApplicationRes.body,
    paymentService,
  };
}

export async function createVisaApplication(
  app: INestApplication,
  dataSource: DataSource,
  userAccessToken: string,
  consultationRequestId: number,
) {
  const photos = await createPhoto(app, dataSource, 3);
  if (photos.length < 3) {
    throw new Error('Not enough photos created');
  }

  const mockVisaInfo = createMockVisaInfoApplication(
    photos[0].id,
    photos[1].id,
    [photos[2].id],
  );

  const visaApplicationRes = await request(app.getHttpServer())
    .post('/visa-applications')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send({
      infoApplication: mockVisaInfo.infoApplication,
      consultationRequestId,
    });

  return visaApplicationRes.body;
}
