export const UserRole = {
  ADMIN: 'ADMIN',
  USER: 'USER',
  AGENCY: 'AGENCY',
  SUPPORTER: 'SUPPORTER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];
