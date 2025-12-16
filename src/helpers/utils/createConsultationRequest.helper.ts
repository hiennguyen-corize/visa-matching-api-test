// helpers/consultationRequest.helper.ts
import { DataSource } from 'typeorm';
import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { faker } from '@faker-js/faker';
import { createVisaType } from './createVisaType.helper';
import { expectStatus } from './expectStatus.helper';

export async function createConsultationRequest(
  app: INestApplication,
  dataSource: DataSource,
  userAccessToken: string,
  agencyId: number,
) {
  const [visaType] = await createVisaType(dataSource);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const payload = {
    agencyId,
    visaType: visaType.id,
    fullName: 'John Doe',
    location: 'Vietnam',
    hasPassport: true,
    travelDate: faker.date
      .future({ years: 1, refDate: tomorrow })
      .toISOString()
      .split('T')[0],
    note: 'Test note',
  };

  const res = await request(app.getHttpServer())
    .post('/consultation-requests')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send(payload);

  await expectStatus(res, HttpStatus.CREATED);

  return request(app.getHttpServer())
    .get('/consultation-requests')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .expect(HttpStatus.OK);
}
