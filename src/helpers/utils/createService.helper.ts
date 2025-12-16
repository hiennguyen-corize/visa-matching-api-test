import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Service } from 'src/visaServices/entities/visaService.entity';
import { mockupServiceData } from '../mockups/services/mockerService.helper';
import { createVisaType } from './createVisaType.helper';
import { createPrefecture } from './createPrefecture.helper';
import { Agency } from 'src/agency/entities/agency.entity';
import { createInfoAgencyWithUser } from './createAgency.helper';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';

export async function createService(
  app: INestApplication,
  dataSource: DataSource,
  agency?: Agency,
): Promise<{
  services: Service[];
  agencyAccessToken: string;
  visaType?: VisaType;
}> {
  let agencyAccessToken: string;

  const serviceRepository = dataSource.getRepository(Service);

  if (!agency) {
    const agencyRes = await createInfoAgencyWithUser(app, dataSource);
    agency = agencyRes.agency;
    agencyAccessToken = agencyRes.accessToken;
  }

  const prefectures = await createPrefecture(dataSource, 1);

  const visaType = await createVisaType(dataSource, 2);

  const services = mockupServiceData(3, prefectures[0], agency, visaType[0]);

  const savedServices = await serviceRepository.save(services);

  return {
    services: savedServices,
    agencyAccessToken,
    visaType: visaType[0],
  };
}
