import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { CourseStore } from '../src/course/course.store.js';
import { testStore } from './database.js';

let app: INestApplication<App>;
beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CourseStore)
    .useFactory({ factory: testStore })
    .compile();
  app = module.createNestApplication();
  await app.init();
});
afterEach(async () => {
  await app.close();
});

it('accepts a solved raven riddle once and rejects missing, incorrect, or reused answers', async () => {
  const client = request(app.getHttpServer());
  const message = 'A rune is missing on the map.';
  const issue = async () => {
    const response = await client
      .get('/course/feedback/riddle')
      .expect(200)
      .expect('Cache-Control', 'no-store');
    const body = response.body as { id: string; question: string; answer?: number };
    expect(body.answer).toBeUndefined();
    const [flock, change] = body.question.match(/\d+/g)!.map(Number);
    return {
      riddle: body.id,
      answer: body.question.includes('flight') ? flock - change : flock + change,
      message,
    };
  };
  const first = await issue();
  await client
    .post('/course/feedback')
    .send({ ...first, answer: 99, email: 'incomplete@', message: 'short' })
    .expect(400)
    .expect((r) => expect(r.body).toMatchObject({ code: 'RIDDLE_WRONG' }));
  await client.post('/course/feedback').send(first).expect(400);
  const second = await issue();
  await client
    .post('/course/feedback')
    .send({ ...second, message: 'short' })
    .expect(400);
  await client.post('/course/feedback').send(second).expect(201);
  await client.post('/course/feedback').send(second).expect(400);
});
it('requires a seal', async () => {
  await request(app.getHttpServer())
    .post('/course/feedback')
    .send({ message: 'A rune is missing on the map.' })
    .expect(400);
});
it('refuses an expired seal', async () => {
  const client = request(app.getHttpServer());
  const response = await client.get('/course/feedback/riddle').expect(200);
  const body = response.body as { id: string };
  await app
    .get(CourseStore)
    .db.run('UPDATE raven_riddles SET expires=0,answer=4 WHERE id=$1', body.id);
  await client
    .post('/course/feedback')
    .send({ message: 'The ferry has no lantern.', riddle: body.id, answer: 4 })
    .expect(400)
    .expect((r) => expect(r.body).toMatchObject({ code: 'RIDDLE_EXPIRED' }));
});
