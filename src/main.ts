import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as bodyParser from 'body-parser';
import * as cookieParser from 'cookie-parser';
import { config } from 'dotenv-safe';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './utils/exceptions.filter';
import { writeFileSync } from 'fs';
import { rawBodyBuffer } from './utils/common';

config({
  allowEmptyValues: false,
  example: '.env.example',
  path: '.env',
});

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  app.use(
    '/payment/webhook',
    bodyParser.raw({ type: 'application/json', verify: rawBodyBuffer }),
  );
  app.use(
    bodyParser.json({ limit: '20mb', verify: rawBodyBuffer }),
    bodyParser.urlencoded({ limit: '20mb', extended: true }),
    cookieParser(),
  );

  // TODO: Set the correct origin for production
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const config = new DocumentBuilder()
    .addBearerAuth()
    .setTitle('Visa Matching API')
    .addServer('/api')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  writeFileSync('./swagger.json', JSON.stringify(document, null, 2));

  await app.listen(process.env.PORT || 3001);
}
void bootstrap();
