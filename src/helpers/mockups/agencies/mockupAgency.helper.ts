import { faker } from '@faker-js/faker';

export const mockAgencyFactory = (userId: number) => {
  return {
    company: faker.company.name(),
    businessNumber: faker.string.numeric(8),
    address: faker.location.streetAddress(),
    bankAccountInfo: faker.finance.accountNumber(),
    user: { id: userId },
  };
};

export const mockAgenciesFactory = (userIds: number[]) => {
  return userIds.map((userId) => mockAgencyFactory(userId));
};
