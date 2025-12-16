import { DataSource } from 'typeorm';
import { HttpStatus, INestApplication } from '@nestjs/common';
import { CreateSystemRequestDto } from 'src/system/dto/createSystemRequest.dto';
import * as request from 'supertest';
import { createAdmin } from './createAdmin.helper';
import {
  COMMISSION_RATE_NAME,
  STRIPE_FIXED_FEE_NAME,
  STRIPE_RATE_NAME,
} from 'src/config/payment.config';

export async function createSystem(
  app: INestApplication,
  dataSource: DataSource,
): Promise<{ accessToken: string }> {
  const payload: CreateSystemRequestDto = {
    data: [
      {
        key: COMMISSION_RATE_NAME,
        value: '10',
      },
      {
        key: STRIPE_RATE_NAME,
        value: '2.9',
      },
      {
        key: STRIPE_FIXED_FEE_NAME,
        value: '0.3',
      },
    ],
  };

  const adminRes = await createAdmin(app, dataSource);

  const res = await request(app.getHttpServer())
    .put(`/admin/system/update`)
    .set('Authorization', `Bearer ${adminRes.accessToken}`)
    .send(payload)
    .expect(HttpStatus.OK);

  return res.body;
}
