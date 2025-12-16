import { faker } from '@faker-js/faker';
import { Agency } from 'src/agency/entities/agency.entity';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';

export const mockupConsultationsData = (
  count: number,
  visaType: VisaType,
  agency: Agency,
) => {
  return Array.from({ length: count }, (_, index) => ({
    fullName: `user ${index + 1}`,
    email: faker.internet.email(),
    phone: '09' + faker.string.numeric(8),
    note: faker.lorem.sentence(),
    travelDate: faker.date.future({ years: 1 }),
    location: 'JP',
    visa: visaType,
    agency,
  }));
};
