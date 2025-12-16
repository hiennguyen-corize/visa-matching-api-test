export const VisaApplicationStatus = {
  PENDING: 'PENDING',
  READY: 'READY',
  ADMINISTRATIVE_PROCESSING: 'ADMINISTRATIVE_PROCESSING',
  ISSUED: 'ISSUED',
  REFUSED: 'REFUSED',
  ADDITIONAL_DOCUMENTS_REQUIRED: 'ADDITIONAL_DOCUMENTS_REQUIRED',
  UPDATED: 'UPDATED',
} as const;

export type VisaApplicationStatus =
  (typeof VisaApplicationStatus)[keyof typeof VisaApplicationStatus];

export const NOTE_NOTE = 'User send visa document';
