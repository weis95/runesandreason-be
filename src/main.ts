import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { env, logLevels } from './config/env.config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: logLevels,
  rawBody: true,
});
app.set('trust proxy', env.TRUSTED_PROXIES);
app.enableCors({ origin: env.CORS_ORIGINS });
app.enableShutdownHooks();

await app.listen(env.BE_PORT);
Logger.log(
  `rune-and-reason API listening on ${await app.getUrl()} (GraphQL: /graphql)`,
  'Bootstrap',
);
