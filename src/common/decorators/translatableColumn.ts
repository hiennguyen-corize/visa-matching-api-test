/* eslint-disable @typescript-eslint/no-explicit-any */
import { Column } from 'typeorm';
import { Translations } from '../types/translation';
import { SupportedLanguages } from 'src/utils/constants';

type Constructor<T = object> = abstract new (...args: any[]) => T;

export function TranslatableEntity<
  TKeys extends string,
  TBase extends Constructor = Constructor,
>(Base: TBase, defaultKeys: readonly TKeys[]) {
  abstract class Translatable extends Base {
    @Column({
      type: 'jsonb',
      nullable: false,
      transformer: {
        to: (value: Translations<TKeys>) => {
          const defaultValue = Object.fromEntries(
            SupportedLanguages.map((lang) => [
              lang,
              Object.fromEntries(defaultKeys.map((k) => [k, ''])),
            ]),
          ) as Translations<TKeys>;

          return Object.fromEntries(
            SupportedLanguages.map((lang) => [
              lang,
              { ...(defaultValue[lang] ?? {}), ...(value?.[lang] ?? {}) },
            ]),
          ) as Translations<TKeys>;
        },
        from: (value: Translations<TKeys>) => value,
      },
    })
    translations!: Translations<TKeys>;
  }

  return Translatable;
}
