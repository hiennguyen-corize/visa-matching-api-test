import { faker } from '@faker-js/faker';
import { UserRole } from 'src/users/types/user.type';

export const mockupRegisterAndLoginData = (
  count: number,
  role: UserRole,
  agreedTerms?: boolean,
) => {
  return Array.from({ length: count }, (_, index) => ({
    email: faker.internet.email(),
    password: '12345678',
    userName: `user ${index + 1}`,
    fullName: faker.person.fullName(),
    phoneNumber: generateFakeVietnamPhoneNumber(),
    role,
    isBusiness: false,
    agreedTerms: agreedTerms ?? true,
  }));
};

export function generateFakeVietnamPhoneNumber(): string {
  const prefixes = ['090', '091', '093', '096', '097', '098'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const number = faker.string.numeric(7);
  return `${prefix}${number}`;
}
