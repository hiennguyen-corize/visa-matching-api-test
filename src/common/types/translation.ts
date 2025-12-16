import { LanguageKey } from 'src/utils/normalize';

export type Translations<TKeys extends string> = Record<
  LanguageKey,
  Partial<Record<TKeys, string>>
>;
