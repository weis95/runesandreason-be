import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.config.js';
import { CourseStore } from '../src/course/course.store.js';

let app: INestApplication<App>;
const previousSecret = env.TURNSTILE_SECRET_KEY;
beforeAll(async () => {
  env.TURNSTILE_SECRET_KEY = 'isolated-test-provider-secret';
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CourseStore)
    .useFactory({ factory: () => new CourseStore(':memory:') })
    .compile();
  app = module.createNestApplication();
  await app.init();
});
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  env.TURNSTILE_SECRET_KEY = previousSecret;
  await app.close();
});
it('requires a proof before every browser write and leaves the signed webhook to its verifier', async () => {
  const client = request(app.getHttpServer());
  for (const path of [
    'feedback',
    'analytics/view',
    'auth/login',
    'auth/register',
    'recovery/request',
    'recovery/reset',
    'checkout',
    'reconcile',
    'logout',
    'quest/1',
    'quest/1/play',
    'quest/1/death',
    'admin/unlock',
    'admin/lock',
  ]) {
    await client
      .post('/course/' + path)
      .send({})
      .expect(400)
      .expect((r) =>
        expect(r.body).toMatchObject({ message: 'Complete the security check and try again.' }),
      );
  }
  await client.get('/course/me').expect(200);
  const webhook = await client.post('/course/payments/webhook').send({});
  expect([400, 503]).toContain(webhook.status);
  expect(webhook.text).toMatch(/payment signature|Webhook is not configured/);
});
it('fails closed and binds each successful proof to one action on the configured host', async () => {
  const verify = vi.fn();
  vi.stubGlobal('fetch', verify);
  const valid = { success: true, action: 'feedback', hostname: new URL(env.SITE_URL).hostname };
  const submit = () =>
    request(app.getHttpServer())
      .post('/course/feedback')
      .set('x-captcha-token', 'test-proof')
      .send({ message: 'The quest icon is missing.' });
  verify.mockRejectedValueOnce(new Error('offline'));
  await submit().expect(503);
  for (const result of [
    { ...valid, success: false },
    { ...valid, action: 'checkout' },
    { ...valid, hostname: 'other.example' },
  ]) {
    verify.mockResolvedValueOnce(Response.json(result));
    await submit().expect(403);
  }
  verify.mockImplementation(() => Promise.resolve(Response.json(valid)));
  await submit().expect(201);
  await submit().expect(403);
  const store = app.get(CourseStore);
  expect(store.db.prepare('SELECT COUNT(*) AS n FROM bug_reports').get()).toEqual({ n: 1 });
});
