export const PaymentServiceStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  HOLD: 'HOLD',
  FAILED: 'FAILED',
  CANCEL: 'CANCEL',
  REJECTED: 'REJECTED',
} as const;

export type PaymentServiceStatus =
  (typeof PaymentServiceStatus)[keyof typeof PaymentServiceStatus];

export const PaymentResultStatus = {
  SUCCESS: 'payment_intent.succeeded',
  HOLD: 'payment_intent.amount_capturable_updated',
  FAILED: 'payment_intent.payment_failed',
  CANCEL: 'payment_intent.canceled',
} as const;

export type PaymentResultStatus =
  (typeof PaymentResultStatus)[keyof typeof PaymentResultStatus];

export type PriceBreakdown = {
  stripeFeeRate: number;
  stripeFee: number;
  systemFeeRate: number;
  systemFee: number;
  stripeFixedFee: number;
  agencyRevenue: number;
  userCharge: number;
};
