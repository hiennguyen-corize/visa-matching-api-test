import { VisaTermType } from 'src/visaTypes/types/visaType.type';
import { mockupTranslations } from '../translations/translations.helper';
import { FIELD_NAME_VISA_TYPE } from 'src/utils/constants';

export const mockupVisaTypesData = (count: number) => {
  const translations = mockupTranslations([FIELD_NAME_VISA_TYPE]);
  return Array.from({ length: count }, (_, index) => ({
    name: `visa type ${index + 1}`,
    translations,
    type:
      Math.random() < 0.5 ? VisaTermType.LONG_TERM : VisaTermType.SHORT_TERM,
  }));
};
