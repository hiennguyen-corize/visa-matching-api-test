import { HttpStatus, INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import * as fs from 'fs';
import * as path from 'path';
import { setupTestApp } from 'src/helpers/test/init.helper';
import { DataSource } from 'typeorm';
import { createFile } from 'src/helpers/utils/createFile.helper';
import { registerAndLogin } from 'src/helpers/test/auth.helper';
import { storageErrorMessages } from 'src/storages/storage.error';

describe('StorageController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let tempFilePaths: string[];
  let accessToken: string;

  const testContext = setupTestApp(app, dataSource, [
    'user',
    'file',
    'visa_attachment_file',
  ]);

  beforeAll(async () => {
    app = testContext.app;
    dataSource = testContext.dataSource;
    tempFilePaths = createFile(3);
  });

  beforeEach(async () => {
    const userRes = await registerAndLogin(app, dataSource);

    accessToken = userRes.accessToken;
  });

  afterAll(() => {
    if (fs.existsSync(tempFilePaths[0])) {
      fs.unlinkSync(tempFilePaths[0]);
    }
  });

  describe('/storages (POST)', () => {
    it('should upload file successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/storage/upload?isPublic=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', tempFilePaths[0])
        .expect(201);

      const relativeUploadPath = res.body.url.split('/uploads/')[1];

      const uploadPath = path.resolve(
        __dirname,
        '../uploads',
        relativeUploadPath,
      );

      if (uploadPath) {
        fs.unlinkSync(uploadPath);
      }
    });

    it('should fail to upload file if no file is attached', async () => {
      return request(app.getHttpServer())
        .post('/storage/upload?isPublic=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  describe('/storages/upload-files (POST)', () => {
    it('should upload multi files successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/storage/upload-files?isPublic=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('files', tempFilePaths[0])
        .attach('files', tempFilePaths[1])
        .attach('files', tempFilePaths[2])
        .expect(201);

      expect(res.body.length).toBe(3);
      expect(res.body[0].url).toContain('/uploads/');

      for (let i = 0; i < res.body.length; i++) {
        const relativeUploadPath = res.body[i].url.split('/uploads/')[1];
        const uploadPath = path.resolve(
          __dirname,
          '../uploads',
          relativeUploadPath,
        );

        if (uploadPath) {
          fs.unlinkSync(uploadPath);
        }
      }
    });

    it('should return 400 if duplicated files', async () => {
      const res = await request(app.getHttpServer())
        .post('/storage/upload-files?isPublic=true')
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('files', tempFilePaths[0])
        .attach('files', tempFilePaths[0])
        .attach('files', tempFilePaths[1])
        .expect(HttpStatus.BAD_REQUEST);

      expect(res.body.message).toContain(
        storageErrorMessages.FILE_IS_DUPLICATED,
      );
    });
  });
});
