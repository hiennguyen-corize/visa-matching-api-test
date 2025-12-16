import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';

import { Region } from '../src/geoLocations/entities/region.entity';
import { DataSource } from 'typeorm';

import { Service } from 'src/visaServices/entities/visaService.entity';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createService } from 'src/helpers/utils/createService.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { faker } from '@faker-js/faker/.';
import { createInfoAgencyWithUser } from 'src/helpers/utils/createAgency.helper';
import { createVisaType } from 'src/helpers/utils/createVisaType.helper';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { createPrefecture } from 'src/helpers/utils/createPrefecture.helper';
import { visaServiceError } from 'src/visaServices/visaService.error';
import * as dayjs from 'dayjs';
import { createPhoto } from 'src/helpers/utils/createPhoto.helper';
import { File } from 'src/storages/entities/file.entity';
import { mockupRegisterAndLoginData } from 'src/helpers/mockups/users/mockupUsers.helper';
import { UserRole } from 'src/users/types/user.type';

describe('VisaServiceController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let services: Service[];
  let agency = null;
  let agencyToken: string;
  let adminAccessToken: string;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'prefecture',
    'region',
    'file',
  ]);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;

    const servicesRes = await createService(app, dataSource);

    services = servicesRes.services;

    agencyToken = servicesRes.agencyAccessToken;
  });

  beforeEach(async () => {
    const adminData = await mockupRegisterAndLoginData(1, UserRole.USER);

    const admin = await registerAndLogin(app, dataSource, adminData[0]);

    await dataSource.query(
      `UPDATE public.user SET role = 'ADMIN' WHERE id = $1`,
      [admin.user.id],
    );

    adminAccessToken = admin.accessToken;
  });

  describe('/services (GET)', () => {
    it('should return list of two service', async () => {
      const response = await request(app.getHttpServer())
        .get('/services')
        .query({ limit: 2, page: 1 })
        .expect(200);

      expect(response.body.items.length).toBe(2);
      expect(response.body.items[0]).toHaveProperty('id');
      expect(response.body.items[0]).toHaveProperty('name');
      expect(response.body.items[0]).toHaveProperty('requirement');
    });

    it('should return list of service by visa type id', async () => {
      const { visaType } = await createService(app, dataSource);
      const visaTypeId = visaType.id;

      const response = await request(app.getHttpServer())
        .get('/services')
        .query({ limit: 2, page: 1, visaTypeId })
        .expect(HttpStatus.OK);

      const visaTypeIds = response.body.items.map(
        (service) => service.visaType.id,
      );
      const isVisaTypeId = visaTypeIds.every((id) => id === visaTypeId);

      expect(isVisaTypeId).toBe(true);
    });

    it('should return rest services', async () => {
      const servicesRes = await createService(app, dataSource);

      services = servicesRes.services;

      const response = await request(app.getHttpServer())
        .get('/services')
        .query({ limit: 2, page: 2 })
        .expect(200);

      expect(response.body.items.length).toBe(1);
    });

    it('should return list of service by key search', async () => {
      const keySearch = await dataSource.getRepository(Region).findOne({
        where: { id: services[0].prefectureId },
      });
      return request(app.getHttpServer())
        .get(`/services?keySearch=${keySearch?.name}`)
        .query({ limit: 2, page: 1 })
        .expect(200);
    });

    it('should return an empty list of service by key search', async () => {
      return request(app.getHttpServer())
        .get(`/services?keySearch=region_name_test`)
        .query({ limit: 2, page: 1 })
        .expect(200)
        .then((res) => {
          expect(res.body.items.length).toBe(0);
        });
    });

    it('should return list of service by processing successfully', async () => {
      services = (await createService(app, dataSource)).services;

      const query = {
        limit: 10,
        page: 1,
        arrivalDate: dayjs().add(6, 'day').toDate(),
      };
      const res = await request(app.getHttpServer())
        .get(`/services`)
        .query(query)
        .expect(HttpStatus.OK);

      expect(res.body.items.length).toBe(3);
      expect(res.body.items[0]).toHaveProperty('id');
      expect(res.body.items[0]).toHaveProperty('requirement');
    });

    it('should return 400 if processing is not valid date range', async () => {
      services = (await createService(app, dataSource)).services;

      const query = {
        limit: 10,
        page: 1,
        arrivalDate: '2025-06-12',
      };

      await request(app.getHttpServer())
        .get(`/services`)
        .query(query)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should return 400 if date is not in the future', async () => {
      services = (await createService(app, dataSource)).services;

      const query = {
        limit: 10,
        page: 1,
        arrivalDate: dayjs().subtract(3, 'day').toDate(),
      };
      const res = await request(app.getHttpServer())
        .get(`/services`)
        .query(query)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(visaServiceError.DATE_NOT_IN_FUTURE);
    });

    it('should return list of services by price range', async () => {
      const servicesRes = await createService(app, dataSource);

      services = servicesRes.services;

      const minPrice = services[0].price - 10;
      const maxPrice = services[0].price + 10;

      return request(app.getHttpServer())
        .get(`/services?minPrice=${minPrice}&maxPrice=${maxPrice}`)
        .query({ limit: 2, page: 1 })
        .expect(HttpStatus.OK)
        .then((res) => {
          expect(res.body.items.length).toBeGreaterThan(0);
        });
    });

    it('should return list of services when min price is valid', async () => {
      const servicesRes = await createService(app, dataSource);

      services = servicesRes.services;

      const minPrice = services[0].price - 10;

      return request(app.getHttpServer())
        .get(`/services?minPrice=${minPrice}`)
        .query({ limit: 2, page: 1 })
        .expect(HttpStatus.OK)
        .then((res) => {
          expect(res.body.items.length).toBeGreaterThan(0);
        });
    });

    it('should return list of service by max price is valid', async () => {
      const servicesRes = await createService(app, dataSource);

      services = servicesRes.services;

      const maxPrice = services[0].price + 10;

      return request(app.getHttpServer())
        .get(`/services?maxPrice=${maxPrice}`)
        .query({ limit: 2, page: 1 })
        .expect(HttpStatus.OK)
        .then((res) => {
          expect(res.body.items.length).toBeGreaterThan(0);
        });
    });

    it('should throw bad request if max price is greater than min price', async () => {
      const servicesRes = await createService(app, dataSource);

      services = servicesRes.services;

      const minPrice = services[0].price - 10;

      const maxPrice = services[0].price + 10;

      return request(app.getHttpServer())
        .get(`/services?minPrice=${maxPrice}&maxPrice=${minPrice}`)
        .query({ limit: 2, page: 1 })
        .expect(HttpStatus.BAD_REQUEST)
        .then((res) => {
          expect(res.body.message).toEqual(
            visaServiceError.MAX_PRICE_MUST_BE_GREATER_THAN_MIN_PRICE,
          );
        });
    });
  });

  describe('/services/:id (GET)', () => {
    beforeEach(async () => {
      agency = await createInfoAgencyWithUser(app, dataSource);
      const servicesRes = await createService(app, dataSource, agency.agency);

      services = servicesRes.services;
    });

    it('should return a detail information of a public service if user not login', async () => {
      const serviceId = services[0].id;
      const res = await request(app.getHttpServer())
        .get(`/services/${serviceId}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('visaType');
      expect(res.body).toHaveProperty('prefecture');
      expect(res.body).toHaveProperty('region');
    });

    it('should return 200 if private service that belongs to agency', async () => {
      const serviceId = services[0].id;

      await dataSource.query(
        `UPDATE "service" SET "is_public" = $1 WHERE "id" = $2`,
        [false, serviceId],
      );

      const res = await request(app.getHttpServer())
        .get(`/services/${serviceId}`)
        .set('Authorization', `Bearer ${agency.accessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('visaType');
      expect(res.body).toHaveProperty('prefecture');
      expect(res.body).toHaveProperty('region');
    });

    it('should return 403 if private service that not belong to agency', async () => {
      const serviceId = services[0].id;

      await dataSource.query(
        `UPDATE "service" SET "is_public" = $1 WHERE "id" = $2`,
        [false, serviceId],
      );

      const newAgency = await createInfoAgencyWithUser(app, dataSource);
      const res = await request(app.getHttpServer())
        .get(`/services/${serviceId}`)
        .set('Authorization', `Bearer ${newAgency.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(
        visaServiceError.YOU_DO_NOT_HAVE_PERMISSION,
      );
    });
  });

  describe('/services (POST)', () => {
    let visa: VisaType;
    let prefecture: Prefecture;
    let accessToken: string;
    let files: File[];

    beforeEach(async () => {
      const visas = await createVisaType(dataSource, 1);

      visa = visas[0];

      const prefectures = await createPrefecture(dataSource, 1);

      prefecture = prefectures[0];

      const res = await createInfoAgencyWithUser(app, dataSource);

      accessToken = await res.accessToken;

      files = await createPhoto(app, dataSource, 1);
    });

    it('Should create visa service successfully', async () => {
      const payload = {
        name: `Service ${faker.number}`,
        fileId: files[0]?.id,
        requirement: {
          passport: true,
          photo: '4x6',
        },
        price: 250,
        processing: '4 days',
        visaTypeId: visa.id,
        prefectureId: prefecture.id,
        isPublic: true,
      };

      await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('Should return 400 if visaTypeId not found', async () => {
      const payload = {
        name: 'Invalid Visa Type',
        fileId: files[0]?.id,
        requirement: {},
        price: 100,
        processing: '2 days',
        visaTypeId: 9999,
        prefectureId: prefecture.id,
        isPublic: true,
      };

      const response = await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe(visaServiceError.VISA_TYPE_NOT_FOUND);
    });

    it('Should return 400 if regionId not found', async () => {
      const payload = {
        name: 'Invalid Region',
        fileId: files[0]?.id,
        requirement: {},
        price: 100,
        processing: '2 days',
        visaTypeId: visa.id,
        prefectureId: 9999,
        isPublic: true,
      };

      const response = await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe(visaServiceError.PREFECTURE_NOT_FOUND);
    });

    it('Should return 403 if user is not agency', async () => {
      const userRes = await registerAndLogin(app, dataSource);

      const normalUserToken = userRes.accessToken;

      const payload = {
        name: 'Not Allowed Service',
        fileId: files[0]?.id,
        requirement: {},
        price: 200,
        processing: '3 days',
        visaTypeId: visa.id,
        prefectureId: prefecture.id,
        isPublic: true,
      };

      await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${normalUserToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/services (DELETE)', () => {
    let agencyToken: string;

    beforeEach(async () => {
      const servicesRes = await createService(app, dataSource);
      services = servicesRes.services;
      agencyToken = servicesRes.agencyAccessToken;
    });

    it('should delete service by id successfully', async () => {
      return request(app.getHttpServer())
        .delete(`/services/${services[0].id}`)
        .set('Authorization', `Bearer ${agencyToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('should fail to delete service by id if not authorized', async () => {
      return request(app.getHttpServer())
        .delete(`/services/${services[0].id}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('Should fail to delete service by ID if service does not belong to agency', async () => {
      const agency = await createInfoAgencyWithUser(app, dataSource);
      return request(app.getHttpServer())
        .delete(`/services/${services[0].id}`)
        .set('Authorization', `Bearer ${agency.accessToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/services (UPDATE)', () => {
    it('should fail to update service if visaTypeId is invalid', async () => {
      return request(app.getHttpServer())
        .put(`/services/${services[0].id}`)
        .send({
          name: faker.person.fullName,
          visaTypeId: 1000000,
        })
        .set('Authorization', `Bearer ${agencyToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should fail to update service if prefectureId is invalid', async () => {
      return request(app.getHttpServer())
        .put(`/services/${services[0].id}`)
        .send({
          name: faker.person.fullName,
          prefectureId: 1000000,
        })
        .set('Authorization', `Bearer ${agencyToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should fail to update service if thumbnail is invalid', async () => {
      return request(app.getHttpServer())
        .put(`/services/${services[0].id}`)
        .send({
          name: faker.person.fullName,
          fileId: 10000000,
        })
        .set('Authorization', `Bearer ${agencyToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should fail to update service if unauthorized', async () => {
      return request(app.getHttpServer())
        .put(`/services/${services[0].id}`)
        .send({
          name: faker.person.fullName,
        })
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/admin/services (GET)', () => {
    it('should return all services with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get('/admin/services?limit=2&page=1')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('items');
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.items.length).toBeLessThanOrEqual(2);
    });
  });
});
