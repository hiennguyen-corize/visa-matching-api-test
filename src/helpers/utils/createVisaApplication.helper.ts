import { DataSource } from 'typeorm';
import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { createService } from './createService.helper';
import { createConsultationRequest } from './createConsultationRequest.helper';
import { createMockVisaInfoApplication } from '../mockups/visaInforApplication/infoApplication.helper';
import { createPhoto } from './createPhoto.helper';
import { expectStatus } from './expectStatus.helper';
import { ConsultationRequestStatus } from 'src/consultationRequests/types/consultationRequest.type';

export async function createVisaApplication(
  app: INestApplication,
  dataSource: DataSource,
  userAccessToken: string,
  agencyAccessToken: string,
  agencyId: number,
) {
  const agency = await dataSource.query('SELECT * FROM agency WHERE id = $1', [
    agencyId,
  ]);

  const { services } = await createService(app, dataSource, agency[0]);
  const serviceId = services[0]?.id;
  if (!serviceId) {
    throw new Error('No service created');
  }

  const photos = await createPhoto(app, dataSource, 3);
  if (photos.length < 3) {
    throw new Error('Not enough photos created');
  }

  const consultationRequestRes = await createConsultationRequest(
    app,
    dataSource,
    userAccessToken,
    agencyId,
  );
  const consultationRequestId = consultationRequestRes.body?.items?.[0]?.id;
  if (!consultationRequestId) {
    throw new Error('No consultation request created');
  }

  const mockVisaInfo = createMockVisaInfoApplication(
    photos[0].id,
    photos[1].id,
    [photos[2].id],
  );

  const updateStatusPayload = {
    status: ConsultationRequestStatus.ACCEPTED,
  };

  await request(app.getHttpServer())
    .patch(`/consultation-requests/${consultationRequestId}/status`)
    .set('Authorization', `Bearer ${agencyAccessToken}`)
    .send(updateStatusPayload)
    .expect(HttpStatus.OK);

  const res = await request(app.getHttpServer())
    .post('/visa-applications')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send({
      serviceIds: [serviceId],
      infoApplication: mockVisaInfo.infoApplication,
      consultationRequestId,
    });
  await expectStatus(res, HttpStatus.CREATED);

  return request(app.getHttpServer())
    .get('/visa-applications')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .expect(HttpStatus.OK);
}
