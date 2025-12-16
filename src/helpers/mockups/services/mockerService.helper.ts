import { faker } from '@faker-js/faker';
import { Agency } from 'src/agency/entities/agency.entity';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';

export const mockupServiceData = (
  count: number,
  prefecture: Prefecture,
  agency: Agency,
  visaType: VisaType,
) => {
  return Array.from({ length: count }, (_, index) => ({
    name: `service ${index + 1}`,
    thumbnail: faker.image.urlPicsumPhotos(),
    requirement: {
      documents: [faker.lorem.words(3), faker.lorem.words(4)],
      note: faker.lorem.sentence(),
    },
    price: parseFloat(faker.finance.amount({ min: 100, max: 1000, dec: 0 })),
    isPublic: true,
    processing: '3 - 5',
    prefectureId: prefecture.id,
    agency: agency,
    visaType: visaType,
  }));
};
