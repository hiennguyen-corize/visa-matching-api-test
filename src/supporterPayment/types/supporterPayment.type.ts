export const SupporterPaymentStatus = {
  PENDING: 'PENDING',
  HOLD: 'HOLD',
  COMPLETED: 'COMPLETED',
  OVERDUE: 'OVERDUE',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;

export type SupporterPaymentStatus =
  (typeof SupporterPaymentStatus)[keyof typeof SupporterPaymentStatus];
