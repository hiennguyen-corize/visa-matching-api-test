export const VisaFileType = {
  USER: 'USER',
  AGENCY: 'AGENCY',
} as const;

export type VisaFileType = (typeof VisaFileType)[keyof typeof VisaFileType];
