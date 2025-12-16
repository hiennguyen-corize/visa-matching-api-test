export const SupporterStatus = {
  ACTIVE: 'ACTIVE',
  LOCKED: 'LOCKED',
  PENDING_PAYMENT: 'PENDING_PAYMENT',
} as const;

export type SupporterStatus =
  (typeof SupporterStatus)[keyof typeof SupporterStatus];
