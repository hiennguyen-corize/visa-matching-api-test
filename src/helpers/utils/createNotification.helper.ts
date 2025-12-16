import { DataSource } from 'typeorm';
import { INestApplication } from '@nestjs/common';
import { Notification } from 'src/notifications/entities/notification.entity';
import { mockNotificationsFactory } from '../mockups/notifications/mockupNotification.helper';

export async function createNotifications(
  app: INestApplication,
  dataSource: DataSource,
  userId: number,
  authorIds: number[],
) {
  const notiRepo = dataSource.getRepository(Notification);

  const list = mockNotificationsFactory(userId, authorIds);

  const notifications = list.map((notification) => {
    return notiRepo.create({
      author: { id: notification.author.id },
      receiver: { id: notification.receiver.id },
      title: notification.title,
      content: notification.content,
      isRead: false,
    });
  });

  await notiRepo.save(notifications);

  return notifications;
}
