import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { validationException } from './common/app-exception';
import { IMPORT_MAX_BODY } from './config/constants';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  // CORS goes first so that parser errors (e.g. 413) still reach the browser with CORS headers
  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : ['http://localhost:3000'];
  app.enableCors({ origin: allowedOrigins });

  // A whole game with media is imported in one request; the general parser skips already-parsed bodies
  app.use(['/games/import', '/games/:id/import-questions'], json({ limit: IMPORT_MAX_BODY }));
  // Media is sent as base64 inside JSON; matches MongoDB's 16 MB document limit
  app.use(json({ limit: '16mb' }));
  app.use(urlencoded({ extended: true }));
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, exceptionFactory: validationException }));

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`Application running on port ${port}`);
}

bootstrap();
