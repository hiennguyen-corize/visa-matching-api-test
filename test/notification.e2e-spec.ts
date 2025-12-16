import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { DataSource } from 'typeorm';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { GetNotificationsRequestDto } from 'src/notifications/dto/GetNotificationsRequest.dto';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createNotifications } from 'src/helpers/utils/createNotification.helper';
import { Notification } from 'src/notifications/entities/notification.entity';

describe('NotificationsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let userRes = null;
  let notifications: Notification[];

  const testContext = setupTestApp(app, dataSource, ['user']);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
  });

  beforeEach(async () => {
    userRes = await registerAndLogin(app, dataSource);
    const agencyRes1 = await createInfoAgencyWithUser(app, dataSource);
    const agencyRes2 = await createInfoAgencyWithUser(app, dataSource);
    const agencyRes3 = await createInfoAgencyWithUser(app, dataSource);

    const authorIds = [
      agencyRes1.agency.user.id,
      agencyRes2.agency.user.id,
      agencyRes3.agency.user.id,
    ];

    notifications = await createNotifications(
      app,
      dataSource,
      userRes.user.id,
      authorIds,
    );
  });

  describe('/notification (GET)', () => {
    it('should get list of notification by userId successfully', async () => {
      const query: GetNotificationsRequestDto = {
        limit: 10,
        afterLastNotiId: null,
      };

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .query(query)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('nextCursor');
      expect(res.body).toHaveProperty('hasMore');

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.hasMore).toBe(false);

      expect(res.body.data.length).toBeGreaterThanOrEqual(3);

      const firstItem = res.body.data[0];

      expect(firstItem).toHaveProperty('id');
      expect(firstItem).toHaveProperty('title');
    });
  });

  describe('/notifications/:id/read (PATCH)', () => {
    it('should mark a notification as read', async () => {
      await request(app.getHttpServer())
        .patch(`/notifications/${notifications[0].id}/read`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const notificationAfter = await dataSource
        .getRepository(Notification)
        .findOneBy({
          id: notifications[0].id,
        });
      expect(notificationAfter.isRead).toBe(true);
    });

    it('should return 404 if notification not found', async () => {
      await request(app.getHttpServer())
        .patch(`/notifications/999999/read`)
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('/notifications/count (GET)', () => {
    it('should return total count of notifications for user', async () => {
      return request(app.getHttpServer())
        .get('/notifications/count')
        .set('Authorization', `Bearer ${userRes.accessToken}`)
        .expect(HttpStatus.OK);
    });
  });
});
