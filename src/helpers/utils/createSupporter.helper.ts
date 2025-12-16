import { faker } from '@faker-js/faker';
import { INestApplication } from '@nestjs/common';
import { Agency } from 'src/agency/entities/agency.entity';
import { Supporter } from 'src/supporter/entities/supporter.entity';
import { User } from 'src/users/entities/user.entity';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { generateFakeVietnamPhoneNumber } from '../mockups/users/mockupUsers.helper';
import { createInfoAgencyWithUser } from './createAgency.helper';

export async function createSupporter(
  app: INestApplication,
  dataSource: DataSource,
  agency?: Agency,
  agencyAccessToken?: string,
): Promise<{
  supporter: Supporter;
  user: User;
  agencyAccessToken: string;
  agency: Agency;
}> {
  let agencyData: { agency: Agency; accessToken: string };

  // If agency is not provided, create a new one
  if (!agency || !agencyAccessToken) {
    agencyData = await createInfoAgencyWithUser(app, dataSource);
    agency = agencyData.agency;
    agencyAccessToken = agencyData.accessToken;
  }

  const payload = {
    email: faker.internet.email(),
    userName: faker.word.words(2),
    fullName: faker.person.fullName(),
    phoneNumber: generateFakeVietnamPhoneNumber(),
    company: faker.company.name(),
    businessNumber: faker.string.numeric(10),
    address: faker.location.streetAddress(),
  };

  // Create supporter via API
  await request(app.getHttpServer())
    .post('/supporter')
    .set('Authorization', `Bearer ${agencyAccessToken}`)
    .send(payload)
    .expect(201);

  // Fetch the created supporter from database
  const supporterRepo = dataSource.getRepository(Supporter);
  const userRepo = dataSource.getRepository(User);

  const user = await userRepo.findOne({
    where: { email: payload.email },
  });

  const supporter = await supporterRepo.findOne({
    where: { user: { id: user.id } },
    relations: ['user', 'agency'],
  });

  return {
    supporter,
    user,
    agencyAccessToken,
    agency,
  };
}
