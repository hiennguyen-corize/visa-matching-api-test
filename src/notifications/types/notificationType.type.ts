export const NotificationType = {
  CONSULTATION: 'CONSULTATION',
  VISA_DOCUMENT: 'VISA_DOCUMENT',
  SYSTEM: 'SYSTEM',
  ADMIN: 'ADMIN',
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];
