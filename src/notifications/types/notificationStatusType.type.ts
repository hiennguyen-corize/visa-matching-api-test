export const NotificationStatusType = {
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
  WARNING: 'WARNING',
  INFO: 'INFO',
} as const;

export type NotificationStatusType =
  (typeof NotificationStatusType)[keyof typeof NotificationStatusType];
