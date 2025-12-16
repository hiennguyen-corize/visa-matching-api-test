export const normalizeString = (value: string): string => {
  return value.trim();
};
const LanguageKeys = {
  ja: 'ja',
  en: 'en',
} as const;

type LanguageKey = (typeof LanguageKeys)[keyof typeof LanguageKeys];

export { LanguageKeys };
export type { LanguageKey };

export type Language = {
  [K in LanguageKey]: Record<string, string>;
};

export type NormalizeMultiParams<T extends string> = {
  languages: Language;
  fieldNames: readonly T[];
  defaults: Record<T, string>;
  currentLanguage?: string;
};

export const normalizeConvertLanguagesMulti = <T extends string>({
  languages,
  fieldNames,
  defaults,
  currentLanguage = LanguageKeys.ja,
}: NormalizeMultiParams<T>): Record<T, string> => {
  const langData = languages?.[currentLanguage] ?? {};

  return fieldNames.reduce<Record<T, string>>(
    (acc, field) => {
      acc[field] = langData[field] || defaults[field];

      return acc;
    },
    {} as Record<T, string>,
  );
};
