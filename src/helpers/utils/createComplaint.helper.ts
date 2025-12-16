import { HttpStatus, INestApplication } from '@nestjs/common';
import { CreateComplaintRequestDto } from 'src/complaints/dto/createComplaintRequest.dto';

import * as request from 'supertest';

export async function createComplaint(
  app: INestApplication,
  consultationId: number,
  userAccessToken: string,
) {
  const payload: CreateComplaintRequestDto = {
    description: 'Description',
    consultationId: consultationId,
  };

  const res = await request(app.getHttpServer())
    .post('/complaints')
    .set('Authorization', `Bearer ${userAccessToken}`)
    .send(payload)
    .expect(HttpStatus.CREATED);

  return res.body;
}

export async function getComplaint(
  app: INestApplication,
  consultationId: number,
  userAccessToken: string,
  adminAccessToken: string,
) {
  await createComplaint(app, consultationId, userAccessToken);

  const res = await request(app.getHttpServer())
    .get('/complaints')
    .set('Authorization', `Bearer ${adminAccessToken}`)
    .expect(HttpStatus.OK);

  return res.body.items[0];
}
