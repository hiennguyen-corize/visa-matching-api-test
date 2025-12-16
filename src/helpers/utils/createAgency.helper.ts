import { Agency } from 'src/agency/entities/agency.entity';
import { DataSource } from 'typeorm';
import { mockupRegisterAndLoginData } from '../mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';
import { registerAndLogin } from '../test/auth.helper';
import { INestApplication } from '@nestjs/common';
import { mockAgencyFactory } from '../mockups/agencies/mockupAgency.helper';
import { faker } from '@faker-js/faker';

export async function createInfoAgencyWithUser(
  app: INestApplication,
  dataSource: DataSource,
): Promise<{ agency: Agency; accessToken: string }> {
  const agencyRepo = dataSource.getRepository(Agency);

  const userData = mockupRegisterAndLoginData(1, UserRole.AGENCY)[0];

  const payload = {
    ...userData,
    company: faker.company.name(),
    businessNumber: faker.string.numeric(10),
    address: faker.location.streetAddress(),
    bankAccountInfo: 'acct_1RoaIUKBpVTHuKtL',
  };
  const userRes = await registerAndLogin(app, dataSource, payload);

  let agency = await agencyRepo.findOne({
    where: { user: { id: userRes.user.id } },
    relations: { user: true },
  });

  if (agency) {
    await dataSource.query(
      'UPDATE agency SET "is_verified" = true WHERE id = $1',
      [agency.id],
    );
  }

  if (!agency) {
    const dataMockupAgency = mockAgencyFactory(userRes.user.id);
    dataMockupAgency.bankAccountInfo = 'acct_1RoaIUKBpVTHuKtL';
    dataMockupAgency.user = userRes.user;
    agency = agencyRepo.create(dataMockupAgency);
    const agencyRes = await agencyRepo.save(agency);

    await dataSource.query(
      'UPDATE agency SET "is_verified" = true WHERE id = $1',
      [agencyRes.id],
    );
  }

  return { agency, accessToken: userRes.accessToken };
}
