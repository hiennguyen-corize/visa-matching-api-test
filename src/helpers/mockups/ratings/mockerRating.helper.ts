import { faker } from '@faker-js/faker';

export const mockupRating = (count) => {
  return Array.from({ length: count }, () => ({
    star: faker.number.int({ min: 1, max: 5 }),
    comment: faker.lorem.sentence(),
  }));
};
