import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { closeApp, initializeApp } from './app.helper';
import { clearDatabase } from './db.helper';

export function setupTestApp(
  app: INestApplication,
  dataSource: DataSource,
  tablesToClear: string[] = [],
) {
  beforeAll(async () => {
    const init = await initializeApp();
    app = init.app;
    dataSource = init.dataSource;
  });

  afterEach(async () => {
    if (tablesToClear.length > 0) {
      await clearDatabase(dataSource, tablesToClear);
    }
  });

  afterAll(async () => {
    await closeApp(app);
  });

  return {
    get app() {
      return app;
    },
    get dataSource() {
      return dataSource;
    },
  };
}
