import { HttpStatus, INestApplication } from '@nestjs/common';

import * as request from 'supertest';

import { DataSource } from 'typeorm';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { VisaTermType } from 'src/visaTypes/types/visaType.type';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { createVisaType } from 'src/helpers/utils/createVisaType.helper';
import { faker } from '@faker-js/faker';
import { createAdmin } from 'src/helpers/utils/createAdmin.helper';
import { mockupTranslations } from 'src/helpers/mockups/translations/translations.helper';
import { FIELD_NAME_VISA_TYPE } from 'src/utils/constants';
import { CreateVisaTypeRequestDto } from 'src/visaTypes/dto/createVisaTypeRequest.dto';
import { CheckListExample } from 'src/visaTypes/dto/visaType.dto';
import { UpdateVisaTypeRequestDto } from 'src/visaTypes/dto/updateVisaTypeRequest.dto';
import { visaTypeError } from 'src/visaTypes/visaTypes.error';
import { VALIDATION_MESSAGE } from 'src/utils/validatorVisaType';

type AdminRes = {
  accessToken: string;
};

describe('VisaController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const numberOfVisaType = 10;
  let adminRes: AdminRes;

  const testContext = setupTestApp(app, dataSource, ['visa_type']);

  const translations = mockupTranslations([FIELD_NAME_VISA_TYPE]);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
    adminRes = await createAdmin(app, dataSource);
  });

  beforeEach(async () => {
    const visaTypeRepo = dataSource.getRepository(VisaType);
    const listVisa = Array.from({ length: numberOfVisaType }, (_) => ({
      translations,
      type:
        Math.random() < 0.5 ? VisaTermType.SHORT_TERM : VisaTermType.LONG_TERM,
    }));

    await visaTypeRepo.save(visaTypeRepo.create(listVisa));
  });

  afterEach(async () => {
    await dataSource.query(`DELETE FROM "visa_type"`);
  });

  describe('/visa-types (GET)', () => {
    it('should return list of visa types', async () => {
      const res = await request(app.getHttpServer())
        .get('/visa-types')
        .set('Cookie', 'locale=en')
        .expect(HttpStatus.OK);

      expect(res.body.length).toBeGreaterThanOrEqual(numberOfVisaType);
    });

    it('should return list of visa type with language is en', async () => {
      const defaultName = 'language';
      const enValue = 'en';
      const jaValue = 'ja';
      const payload = {
        translations: { en: { name: enValue }, ja: { name: jaValue } },
        name: defaultName,
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get('/visa-types')
        .set('Cookie', 'locale=en')
        .expect(HttpStatus.OK);

      const enVisaType = res.body.find((v: VisaType) => v.name === enValue);
      expect(enVisaType).toBeDefined();
    });

    it('should return list of visa type with language is ja', async () => {
      const defaultName = 'language';
      const enValue = 'en';
      const jaValue = 'ja';
      const payload = {
        translations: { en: { name: enValue }, ja: { name: jaValue } },
        name: defaultName,
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get('/visa-types')
        .set('Cookie', 'locale=ja')
        .expect(HttpStatus.OK);

      const enVisaType = res.body.find((v: VisaType) => v.name === jaValue);
      expect(enVisaType).toBeDefined();
    });

    it('should return list of visa type with language is ja and cookie is ja', async () => {
      const defaultName = 'language';
      const enValue = 'language is en';
      const payload = {
        translations: { en: { name: enValue } },
        name: defaultName,
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get('/visa-types')
        .set('Cookie', 'locale=ja')
        .expect(HttpStatus.OK);

      const enVisaType = res.body.find((v: VisaType) => v.name === defaultName);
      expect(enVisaType).toBeDefined();
    });

    it('should return list of visa type with language is fr', async () => {
      const defaultName = 'language';
      const enValue = 'language is en';
      const jaValue = 'language is ja';
      const payload = {
        translations: { en: { name: enValue }, ja: { name: jaValue } },
        name: defaultName,
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .get('/visa-types')
        .set('Cookie', 'locale=fr')
        .expect(HttpStatus.OK);

      const enVisaType = res.body.find((v: VisaType) => v.name === defaultName);
      expect(enVisaType).toBeDefined();
    });
  });

  describe('/visa-types/:id (GET)', () => {
    it('should return a info of visa type', async () => {
      const visaType = await createVisaType(dataSource, 1);

      const res = await request(app.getHttpServer())
        .get(`/visa-types/${visaType[0].id}`)
        .set('Cookie', 'locale=en')
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('name');
      expect(res.body).toHaveProperty('type');
      expect(res.body).toHaveProperty('translations');
      expect(res.body).toHaveProperty('documentsRequired');
    });
  });

  describe('/visa-types (POST)', () => {
    it('should create visa type successfully', async () => {
      const payload = {
        name: 'Visa Type',
        translations,
        type: VisaTermType.LONG_TERM,
      };

      return request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);
    });

    it('should fail to create visa type without authorization', async () => {
      const payload = {
        name: 'Visa Type',
        translations,
        type: VisaTermType.LONG_TERM,
      };

      return request(app.getHttpServer())
        .post('/visa-types')
        .send(payload)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return 400 if create visa type with missing fields', async () => {
      const payload = {
        type: VisaTermType.LONG_TERM,
      };

      const res = await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'name should not be empty',
          'name must be a string',
        ]),
      );
    });

    it('should create visa type successfully with documentRequired', async () => {
      const payload: CreateVisaTypeRequestDto = {
        name: 'Visa Type',
        type: VisaTermType.LONG_TERM,
        documentsRequired: { checkList: CheckListExample },
      };

      const res = await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('documentsRequired');
      expect(res.body.documentsRequired).toHaveProperty('checkList');
      expect(typeof res.body.documentsRequired.checkList).toBe('object');
    });

    it('should return 400 if create a visa type with an invalid key in documentsRequired', async () => {
      const payload = {
        name: 'Visa Type',
        type: VisaTermType.LONG_TERM,
        documentsRequired: { checkListTest: CheckListExample },
      };

      const res = await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        VALIDATION_MESSAGE.INVALID_DOCUMENT_REQUIRED_STRUCTURE,
      );
    });

    it('should return 400 if create visa type with existed name', async () => {
      const payload = {
        name: 'Visa Type',
        translations,
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .post('/visa-types')
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.FORBIDDEN);

      expect(res.body.message).toContain(visaTypeError.NAME_ALREADY_EXISTS);
    });
  });

  describe('/visa-types (PUT)', () => {
    it('should update visa type successfully', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      const payload = {
        translations,
        type: VisaTermType.LONG_TERM,
      };

      return request(app.getHttpServer())
        .put(`/visa-types/${visaTypes[0].id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);
    });

    it('should return a 404 if visa type not found', async () => {
      const payload = {
        translations,
        type: VisaTermType.LONG_TERM,
      };

      return request(app.getHttpServer())
        .put(`/visa-types/1000000`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should fail to update visa type without authorization', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      const payload = {
        name: `${faker.word}`,
        type: VisaTermType.LONG_TERM,
      };

      return request(app.getHttpServer())
        .put(`/visa-types/${visaTypes[0].id}`)
        .send(payload)
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should update visa type successfully with documentsRequired', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      const payload: UpdateVisaTypeRequestDto = {
        documentsRequired: { checkList: CheckListExample },
      };

      const res = await request(app.getHttpServer())
        .put(`/visa-types/${visaTypes[0].id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('documentsRequired');
      expect(res.body.documentsRequired).toHaveProperty('checkList');
      expect(typeof res.body.documentsRequired.checkList).toBe('object');
    });

    it('should return 400 if update a visa type with an invalid key in documentsRequired', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      const payload = {
        documentsRequired: { checkListTest: CheckListExample },
      };

      const res = await request(app.getHttpServer())
        .put(`/visa-types/${visaTypes[0].id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        VALIDATION_MESSAGE.INVALID_DOCUMENT_REQUIRED_STRUCTURE,
      );
    });

    it('should return 409 if update visa type with existed name', async () => {
      const payload1 = {
        name: 'Visa Name 1',
        type: VisaTermType.LONG_TERM,
      };

      const payload2 = {
        name: 'Visa Name 2',
        type: VisaTermType.LONG_TERM,
      };

      await request(app.getHttpServer())
        .post(`/visa-types`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload1)
        .expect(HttpStatus.CREATED);

      const visaTypeRes = await request(app.getHttpServer())
        .post(`/visa-types`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload2)
        .expect(HttpStatus.CREATED);

      const res = await request(app.getHttpServer())
        .put(`/visa-types/${visaTypeRes.body.id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload1)
        .expect(HttpStatus.CONFLICT);

      expect(res.body.message).toContain(visaTypeError.NAME_ALREADY_EXISTS);
    });

    it('should return 400 if update a visa type with an invalid value in documentsRequired', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      const checkListExample = [
        {
          typeGroup: 'work routes',
          documentGroups: [
            {
              name: 'Optional',
              documents: [
                { name: 'Test 1', checked: false },
                { name: 'Test 2', checked: false, options: [] },
                {
                  name: 'Test 3',
                  checkedT: false,
                  options: [
                    { id: '1764062009359', checked: false },
                    { id: '1764062015227', name: 'Test 2', checked: false },
                    { id: '1764062015795', name: 'Test 3', checked: false },
                  ],
                },
              ],
            },
          ],
        },
      ];

      const payload = {
        documentsRequired: { checkList: checkListExample },
      };

      const res = await request(app.getHttpServer())
        .put(`/visa-types/${visaTypes[0].id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .send(payload)
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        VALIDATION_MESSAGE.INVALID_DOCUMENT_REQUIRED_STRUCTURE,
      );
    });
  });

  describe('/visa-types (DELETE)', () => {
    it('should delete visa type successfully', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      return request(app.getHttpServer())
        .delete(`/visa-types/${visaTypes[0].id}`)
        .set('Authorization', `Bearer ${adminRes.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('should fail to delete visa type if not authenticated', async () => {
      const visaTypes = await createVisaType(dataSource, 1);

      return request(app.getHttpServer())
        .delete(`/visa-types/${visaTypes[0].id}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
