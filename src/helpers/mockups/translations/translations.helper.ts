import { faker } from '@faker-js/faker';
import { SupportedLanguages } from 'src/utils/constants';

export const mockupTranslations = (
  fieldName: string[],
): { [x: string]: Record<string, string> } => {
  const translations = SupportedLanguages.map((lang) => {
    return {
      [lang]: fieldName.reduce(
        (acc, field) => {
          acc[field] = faker.string.uuid();
          return acc;
        },
        {} as Record<string, string>,
      ),
    };
  }).reduce((acc, el) => ({ ...acc, ...el }), {});

  return translations;
};
