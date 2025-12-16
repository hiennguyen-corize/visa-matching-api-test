import { faker } from '@faker-js/faker';

export const mockNotificationFactory = (
  receiverId: number,
  authorId: number,
) => {
  return {
    title: faker.lorem.lines(1),
    content: faker.lorem.lines(1),
    isRead: false,
    author: { id: authorId },
    receiver: { id: receiverId },
  };
};

export const mockNotificationsFactory = (
  userId: number,
  authorIds: number[],
) => {
  return authorIds.map((authorId) => mockNotificationFactory(userId, authorId));
};
