import { faker } from '@faker-js/faker';
import { InfoApplicationDto } from 'src/visaApplications/dto/infoApplication.dto';

export function createMockVisaInfoApplication(
  photoId: number,
  passportScanId: number,
  supportingDocIds: number[],
): {
  infoApplication: InfoApplicationDto;
} {
  return {
    infoApplication: {
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      dateOfBirth: faker.date
        .birthdate({ min: 18, max: 65, mode: 'age' })
        .toISOString()
        .split('T')[0],
      nationality: faker.location.country(),
      passportNumber: `X${faker.number.int({ min: 10000000, max: 99999999 })}`,
      passportExpiry: faker.date
        .future({ years: 5 })
        .toISOString()
        .split('T')[0],
      visaType: faker.helpers.arrayElement(['Tourist', 'Business', 'Student']),
      destinationCountry: faker.location.country(),
      travelDate: '2025-07-01',
      returnDate: '2025-07-15',
      address: faker.location.streetAddress({ useFullAddress: true }),
      phone: faker.phone.number(),
      email: faker.internet.email(),
      purpose: faker.helpers.arrayElement(['Vacation', 'Meeting', 'Study']),
      passportScanId,
      photoId,
      supportingDocIds,
    },
  };
}
