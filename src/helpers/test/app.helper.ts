import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { DataSource } from 'typeorm';
import * as bodyParser from 'body-parser';
import * as cookieParser from 'cookie-parser';

export async function initializeApp(): Promise<{
  app: INestApplication;
  dataSource: DataSource;
}> {
  process.env.NODE_ENV = 'test';
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.use('/payment/webhook', bodyParser.raw({ type: 'application/json' }));
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.init();
  const dataSource = app.get(DataSource);

  return { app, dataSource };
}

export async function closeApp(app: INestApplication): Promise<void> {
  await app.close();
}
