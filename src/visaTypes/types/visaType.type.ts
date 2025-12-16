export const VisaTermType = {
  SHORT_TERM: 'SHORT_TERM',
  LONG_TERM: 'LONG_TERM',
} as const;

export type VisaTermType = (typeof VisaTermType)[keyof typeof VisaTermType];

export type VisaTypeNameEntry = {
  key: string;
  name: string;
};

export type VisaTypeNameObject = {
  language: VisaTypeNameEntry[];
};
