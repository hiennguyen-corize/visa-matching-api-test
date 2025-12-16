import { faker } from '@faker-js/faker';

export const mockupFile = (count: number) => {
  return Array.from({ length: count }, () => ({
    fileUri: faker.image.dataUri({ width: 200, height: 200 }),
  }));
};
