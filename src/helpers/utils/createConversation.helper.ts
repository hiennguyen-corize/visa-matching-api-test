import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { CreateConversationRequestDto } from 'src/twilio/dto/createConversationRequest.dto';

export async function createConversations(
  app: INestApplication,
  userRes,
  agencyRes,
  consultationRes,
) {
  const payload: CreateConversationRequestDto = {
    userId: userRes.user.id,
    agencyId: agencyRes.agency.id,
    consultationId: consultationRes.id,
  };
  const res = await request(app.getHttpServer())
    .post('/twilio/conversation')
    .send(payload)
    .set('Authorization', `Bearer ${userRes.accessToken}`)
    .expect(HttpStatus.CREATED);

  expect(res.body).toHaveProperty('conversationSid');

  return res.body.items;
}
