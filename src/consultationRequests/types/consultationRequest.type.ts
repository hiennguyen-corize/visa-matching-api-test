export const ConsultationRequestStatus = {
  PENDING: 'PENDING',
  CANCELLED: 'CANCELLED',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FINISHED: 'FINISHED',
  REVIEWED: 'REVIEWED',
} as const;

export type ConsultationRequestStatus =
  (typeof ConsultationRequestStatus)[keyof typeof ConsultationRequestStatus];
