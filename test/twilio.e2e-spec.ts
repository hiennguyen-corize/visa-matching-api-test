import { HttpStatus, INestApplication } from '@nestjs/common';

import * as request from 'supertest';

import { DataSource } from 'typeorm';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { UserRole } from 'src/users/types/user.type';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { CreateConversationRequestDto } from 'src/twilio/dto/createConversationRequest.dto';
import { createConsultationRequest } from 'src/helpers/utils/createConsultationRequest.helper';
import { createConversations } from 'src/helpers/utils/createConversation.helper';
import { twilioErrorMessages } from 'src/twilio/twilio.error';

describe('TwilioController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let userRes = null;
  let agencyRes = null;
  let consultation = null;
  let consultation1 = null;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'refresh_token',
    'twilio_room',
  ]);

  beforeEach(() => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    const userData = mockupRegisterAndLoginData(1, UserRole.USER)[0];
    userRes = await registerAndLogin(app, dataSource, userData);

    agencyRes = await createInfoAgencyWithUser(app, dataSource);
    const agencyRes1 = await createInfoAgencyWithUser(app, dataSource);

    consultation = (
      await createConsultationRequest(
        app,
        dataSource,
        userRes.accessToken,
        agencyRes.agency.id,
      )
    ).body.items[0];

    consultation1 = (
      await createConsultationRequest(
        app,
        dataSource,
        userRes.accessToken,
        agencyRes1.agency.id,
      )
    ).body.items[0];

    await createConversations(app, userRes, agencyRes1, consultation1);
  });

  describe('twilio/token (POST) Provide access token to login SDK Twilio', () => {
    it('should create successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/twilio/token')
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.CREATED);

      expect(typeof res.text).toBe('string');
    });
  });

  describe('twilio/conversation (POST) Create conversation between user and agency', () => {
    jest.setTimeout(20000);
    it('should create successfully', async () => {
      const payload: CreateConversationRequestDto = {
        userId: userRes.user.id,
        agencyId: agencyRes.agency.id,
        consultationId: consultation.id,
      };

      const res = await request(app.getHttpServer())
        .post('/twilio/conversation')
        .send(payload)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('conversationSid');
    });

    it('should return 404 if user or agency not found', async () => {
      const fakeUserId = -1;
      const payload: CreateConversationRequestDto = {
        userId: fakeUserId,
        agencyId: agencyRes.agency.id,
        consultationId: consultation.id,
      };
      await request(app.getHttpServer())
        .post('/twilio/conversation')
        .send(payload)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('twilio/conversations/:userId (GET) Get list of conversations by userId', () => {
    it('should return list of conversations by userId successfully', async () => {
      const res = await request(app.getHttpServer())
        .get(`/twilio/conversations/${userRes.user.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .query({ page: 1, limit: 10 })
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('meta');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeGreaterThanOrEqual(1);

      const firstItem = res.body.items[0];

      expect(firstItem).toHaveProperty('id');
      expect(firstItem).toHaveProperty('conversationSid');
    });
  });

  describe('twilio/consultation/:consultationId (GET) Get a conversation by consultationId', () => {
    it('should return a conversation by consultationId successfully', async () => {
      const res = await request(app.getHttpServer())
        .get(`/twilio/consultation/${consultation1.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('conversationSid');
      expect(res.body).toHaveProperty('roomName');
    });

    it('should return 404 if consultation not found', async () => {
      const res = await request(app.getHttpServer())
        .get(`/twilio/consultation/${consultation.id}`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(res.body.message).toContain(
        twilioErrorMessages.TWILIO_ROOM_NOT_FOUND,
      );
    });
  });
});
