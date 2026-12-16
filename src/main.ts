import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { env, logLevels } from './config/env.config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: logLevels,
  rawBody: true,
});
app.set('trust proxy', env.TRUSTED_PROXIES);
if (env.NODE_ENV === 'production') {
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.secure || (req.method === 'GET' && req.path === '/health')) return next();
    res.status(403).json({ message: 'HTTPS required.' });
  });
}
app.enableCors({ origin: env.CORS_ORIGINS });
app.enableShutdownHooks();

await app.listen(env.BE_PORT);
Logger.log(
  `rune-and-reason API listening on ${await app.getUrl()} (GraphQL: /graphql)`,
  'Bootstrap',
);
