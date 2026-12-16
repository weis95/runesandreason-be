import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac, randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.config.js';
import { CourseStore } from '../src/course/course.store.js';
import type { Frame } from '../src/course/encounter-frame.js';
import { issueSetup } from '../src/course/owner-setup.js';
import { SubmissionGuard } from '../src/security/submission.guard.js';
import { testStore } from './database.js';
import { testPasskey } from './passkey.js';

const accountOf = (response: { body: unknown }) =>
  (response.body as { account: Awaited<ReturnType<CourseStore['view']>> }).account;

describe('rune-and-reason-be (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SubmissionGuard)
      .useValue({ canActivate: () => true })
      .overrideProvider(CourseStore)
      .useFactory({ factory: testStore })
      .compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires a verified owner passkey, returns scoped data and revokes the console session', async () => {
    const server = app.getHttpServer();
    const store = app.get(CourseStore);
    const origin = new URL(env.SITE_URL).origin;
    const client = request.agent(server).set('Origin', origin);
    const authenticator = testPasskey(new URL(env.SITE_URL).origin);
    const setup = await issueSetup(store.db);
    const begin = (token?: string) => client.post('/course/admin/passkey').send({ setup: token });
    const signIn = () => client.post('/course/admin/unlock');
    const challenge = async (token?: string) => {
      const result = await begin(token).expect(201);
      return result.body as { id: string; options: { challenge: string } };
    };
    const learner = await store.create(
      'test-access@example.test',
      'Test learner',
      'test-hash',
      'test-salt',
    );
    await client
      .get('/course/admin/overview')
      .set('Cookie', 'laerred_session=' + (await store.session(learner.id)))
      .expect(401);
    await request(server).post('/course/admin/passkey').send({ setup }).expect(403);
    await request(server)
      .post('/course/admin/passkey')
      .set('Origin', 'https://other.example')
      .send({ setup })
      .expect(403);
    await begin().expect(401);
    await begin('0'.repeat(64)).expect(401);
    const registration = await challenge(setup);
    const enrolled = await signIn()
      .send({
        id: registration.id,
        setup,
        response: authenticator(registration.options.challenge, true),
      })
      .expect(201);
    await expect(issueSetup(store.db)).rejects.toThrow('already registered');
    await begin(setup).expect(401);
    const login = await challenge();
    const assertion = { id: login.id, response: authenticator(login.options.challenge) };
    const result = await signIn().send(assertion).expect(201);
    await signIn().send(assertion).expect(401);
    await client
      .get('/course/admin/overview')
      .set('Cookie', enrolled.get('Set-Cookie')![0].split(';')[0])
      .expect(401);
    const [header] = result.get('Set-Cookie') ?? [];
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Strict');
    expect(header).toContain('Path=/api/course/admin');
    const cookie = header.split(';')[0];
    const overview = () => client.get('/course/admin/overview').set('Cookie', cookie);
    const preview = (credential: string) =>
      client
        .post('/course/admin/preview')
        .set('Cookie', credential)
        .send({ id: 103, action: 'open', moves: [] });
    await preview('laerred_session=' + (await store.session(learner.id))).expect(401);
    await preview(cookie)
      .expect(201)
      .expect((r) =>
        expect((r.body as { encounter: Frame }).encounter.actions.length).toBeGreaterThan(0),
      );
    await overview()
      .expect(200)
      .expect('Cache-Control', 'private, no-store')
      .expect((r) => {
        const data = r.body as { users: { learners: { reference: string }[] } };
        expect(data.users.learners.map((account) => account.reference)).toContain(
          learner.id.slice(0, 13),
        );
        expect(r.text).not.toContain('test-access@example.test');
        expect(r.text).not.toContain('test-hash');
      });
    await request(server)
      .get('/course/admin/overview')
      .set('Cookie', cookie)
      .set('Sec-Fetch-Site', 'cross-site')
      .expect(403);
    await request(server)
      .post('/course/admin/lock')
      .set('Cookie', cookie)
      .set('Origin', 'null')
      .expect(403);
    const activity = () => client.post('/course/admin/activity').set('Cookie', cookie).send({});
    const expires = Date.now() + 60000;
    await activity().expect(201);
    await store.db.exec('UPDATE admin_sessions SET idle_until=0');
    await activity().expect(401);
    await overview().expect(401);
    await store.db.run('UPDATE admin_sessions SET idle_until=$1', expires);
    await store.db.exec('UPDATE admin_sessions SET expires=0');
    await preview(cookie).expect(401);
    await overview().expect(401);
    await store.db.run('UPDATE admin_sessions SET expires=$1', expires);
    await client.post('/course/admin/lock').set('Cookie', cookie).expect(201);
    await overview().expect(401);
    const audit = (await store.db.all('SELECT event FROM owner_audit')).map((row) => row.event);
    expect(audit).toEqual(
      expect.arrayContaining([
        'setup',
        'origin_rejected',
        'login_failed',
        'registration',
        'login',
        'logout',
      ]),
    );
  });

  it('plays all guild boss controls through the API and saves only winning verdicts', async () => {
    const client = request.agent(app.getHttpServer());
    const email = 'boss-trials@example.test';
    await client
      .post('/course/auth/register')
      .send({ email, name: 'Rune Keeper', password: 'example-password' })
      .expect(201);
    const store = app.get(CourseStore);
    const owner = (await store.byEmail(email))!.id;
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', owner);
    for (const [id, tools, verdict] of [
      [28, [1], 1],
      [43, [2, 0], 0],
      [58, [2, 1], 1],
      [73, [0, 0], 0],
      [88, [1], 1],
      [103, [0], 0],
    ] as const) {
      const path = '/course/quest/' + id;
      await client.get(path).expect(403);
      for (const parent of [id - 2, id - 1])
        await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,$2)', owner, parent);
      await client.get(path).expect(403);
      const gateway = [5, 1, 3, 0, 4, 7][(id - 28) / 15];
      await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,$2)', owner, gateway);
      const start = await client.get(path).expect(200);
      let frame = (start.body as { encounter: Frame }).encounter;
      for (const tool of tools) {
        const response = await client
          .post(path + '/play')
          .send({ moves: frame.actions[tool].moves })
          .expect(201);
        frame = response.body as Frame;
      }
      const judgment = (
        await client
          .post(path + '/play')
          .send({ moves: frame.actions.at(-1)!.moves })
          .expect(201)
      ).body as Frame;
      expect(judgment.phase).toBe(1);
      await client
        .post(path)
        .send({ moves: judgment.actions[1 - verdict].moves })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
      expect(await store.progress(owner)).not.toContain(id);
      await client
        .post(path)
        .send({ moves: judgment.actions[verdict].moves })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: true }));
      expect(await store.progress(owner)).toContain(id);
    }
  });
  it('fulfills a signed paid checkout with no browser return and handles duplicate delivery', async () => {
    const store = app.get(CourseStore);
    const user = await store.create('webhook@example.test', 'Tester', 'hash', 'salt');
    await store.db.run('UPDATE learners SET checkout=$1 WHERE id=$2', 'session-1', user.id);
    const old = env.STRIPE_WEBHOOK_SECRET;
    env.STRIPE_WEBHOOK_SECRET = 'test-signing-key';
    try {
      async function deliver(status: string, type: string, amount: number, valid = true) {
        const payload = JSON.stringify({
          type,
          data: {
            object: {
              id: 'session-1',
              url: null,
              status: 'complete',
              payment_status: status,
              amount_total: amount,
              currency: 'eur',
              client_reference_id: user.id,
            },
          },
        });
        const t = Math.floor(Date.now() / 1000);
        const sig = createHmac('sha256', 'test-signing-key')
          .update(t + '.' + payload)
          .digest('hex');
        return request(app.getHttpServer())
          .post('/course/payments/webhook')
          .set('Content-Type', 'application/json')
          .set('stripe-signature', 't=' + t + ',v1=' + (valid ? sig : 'invalid'))
          .send(payload);
      }
      expect((await deliver('paid', 'checkout.session.completed', 2900, false)).status).toBe(400);
      expect((await deliver('unpaid', 'checkout.session.completed', 2900)).status).toBe(201);
      expect((await deliver('paid', 'checkout.session.completed', 1200)).status).toBe(201);
      expect((await store.byId(user.id))?.paid).toBe(0);
      for (let i = 0; i < 2; i++)
        expect(
          (await deliver('paid', 'checkout.session.async_payment_succeeded', 2900)).status,
        ).toBe(201);
      expect(
        await store.db.all('SELECT amount_cents FROM guild_payments WHERE learner=$1', user.id),
      ).toEqual([{ amount_cents: 2900 }]);
      const invoice = {
        status_transitions: { paid_at: 1750000000 },
        id: 'in_test',
        status: 'paid',
        number: 'TEST-001',
        currency: 'eur',
        amount_paid: 2900,
        customer_email: user.email,
        invoice_pdf: 'https://pay.stripe.com/invoice/test/pdf',
        metadata: { learner: user.id, laerred_product: 'lantern-guild' },
      };
      async function sendInvoice(object: unknown) {
        const payload = JSON.stringify({ type: 'invoice.paid', data: { object } });
        const t = Math.floor(Date.now() / 1000);
        const sig = createHmac('sha256', 'test-signing-key')
          .update(t + '.' + payload)
          .digest('hex');
        await request(app.getHttpServer())
          .post('/course/payments/webhook')
          .set('Content-Type', 'application/json')
          .set('stripe-signature', 't=' + t + ',v1=' + sig)
          .send(payload)
          .expect(201);
      }
      await sendInvoice({ ...invoice, id: 'in_other', metadata: {} });
      await sendInvoice(invoice);
      await sendInvoice(invoice);
      expect(
        await store.db.all('SELECT invoice_paid_at FROM guild_payments WHERE learner=$1', user.id),
      ).toEqual([{ invoice_paid_at: new Date(1750000000000).toISOString() }]);
      expect(await store.db.all('SELECT invoice, recipient FROM guild_invoice_emails')).toEqual([
        { invoice: 'in_test', recipient: user.email },
      ]);
      expect((await store.byId(user.id))?.paid).toBe(1);
    } finally {
      env.STRIPE_WEBHOOK_SECRET = old;
    }
  });
  it('restores a completed purchase when checkout is reopened and clears expired pending state', async () => {
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'payment-return@example.test',
      name: 'Pilgrim',
      password: 'test-password',
    };
    await client.post('/course/auth/register').send(profile).expect(201);
    const store = app.get(CourseStore);
    const user = (await store.byEmail(profile.email))!;
    await store.db.run('UPDATE learners SET checkout=$1 WHERE id=$2', 'session-return', user.id);
    const previousKey = env.STRIPE_SECRET_KEY;
    env.STRIPE_SECRET_KEY = 'rk_test_example';
    const session = {
      id: 'session-return',
      url: null,
      client_reference_id: user.id,
      amount_total: 2900,
      currency: 'eur',
    };
    const stripe = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        Response.json({ ...session, status: 'expired', payment_status: 'unpaid' }),
      )
      .mockResolvedValueOnce(
        Response.json({ ...session, status: 'complete', payment_status: 'paid' }),
      );
    try {
      await client
        .post('/course/reconcile')
        .send({})
        .expect(201)
        .expect((r) =>
          expect(r.body).toMatchObject({ paymentPending: false, account: { paid: false } }),
        );
      await client
        .post('/course/checkout')
        .send({})
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ account: { paid: true } }));
      await client.post('/course/checkout').send({}).expect(403);
      expect(stripe).toHaveBeenCalledTimes(2);
      expect(stripe.mock.calls.every(([, options]) => options?.method === 'GET')).toBe(true);
    } finally {
      stripe.mockRestore();
      env.STRIPE_SECRET_KEY = previousKey;
    }
  });
  it('recovers paid access once, revokes old sessions and preserves progress', async () => {
    const client = request.agent(app.getHttpServer()),
      email = 'recovery@example.test';
    const originalKey = env.RESEND_API_KEY,
      originalFrom = env.RECOVERY_FROM;
    env.RESEND_API_KEY = 'test';
    env.RECOVERY_FROM = 'test@example.test';
    let token = '';
    const mail = vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      if (typeof init?.body !== 'string') throw new Error('Missing email');
      const message = JSON.parse(init.body) as { text: string; to: string };
      expect(message.to).toBe(email);
      const link = new URL(message.text.match(/https?:\/\/[^\s]+/)![0]);
      expect(link.origin).toBe(new URL(env.SITE_URL).origin);
      expect(link.pathname).toBe('/recover');
      token = link.hash.slice(1);
      return Promise.resolve(Response.json({ id: 'local' }));
    });
    try {
      await client
        .post('/course/auth/register')
        .send({ email, name: 'Keeper', password: 'before-reset', answers: [1] })
        .expect(201);
      const store = app.get(CourseStore);
      await store.db.run('UPDATE learners SET paid=1 WHERE email=$1', email);
      const reset = () =>
        client.post('/course/recovery/reset').send({ token, password: 'after-reset' });
      await client.post('/course/recovery/request').send({ email }).expect(201);
      await client.post('/course/recovery/request').send({ email }).expect(201);
      await client
        .post('/course/recovery/request')
        .send({ email: 'unknown-keeper@example.test' })
        .expect(201);
      expect(mail).toHaveBeenCalledTimes(1);
      await store.db.run(
        'UPDATE recovery SET expires=$1 WHERE learner=$2',
        Date.now() + 1200000,
        (await store.byEmail(email))!.id,
      );
      mail.mockResolvedValueOnce(Response.json({}, { status: 503 }));
      await client.post('/course/recovery/request').send({ email }).expect(503);
      // The message already in the learner’s inbox must still work.
      await reset().expect(201);
      await reset().expect(400);
      await client.get('/course/me').expect((r) => expect(r.body).toMatchObject({ account: null }));
      await client.post('/course/auth/login').send({ email, password: 'before-reset' }).expect(401);
      await client
        .post('/course/auth/login')
        .send({ email, password: 'after-reset' })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ account: { paid: true, completed: [0] } }));
      await client.post('/course/recovery/request').send({ email }).expect(201);
      await store.db.run(
        'UPDATE recovery SET expires=0 WHERE learner=$1',
        (await store.byEmail(email))!.id,
      );
      await reset().expect(400);
    } finally {
      mail.mockRestore();
      env.RESEND_API_KEY = originalKey;
      env.RECOVERY_FROM = originalFrom;
    }
  });
  it('GET /health', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'rune-and-reason-be' });
  });

  it('POST /graphql { health }', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: '{ health { status service } }' })
      .expect(200);
    expect(res.body).toEqual({ data: { health: { status: 'ok', service: 'rune-and-reason-be' } } });
  });
  it('merges free progress, verifies purchase, and awards a stable certificate', async () => {
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'learner@example.test',
      name: 'Test Learner',
      password: 'example-password',
    };
    await client
      .post('/course/auth/register')
      .send({ ...profile, answers: [1, 2, 0, 3] })
      .expect(201);
    await client.get('/course/quest/3').expect(200);
    await client.post('/course/quest/3/play').send({ moves: [] }).expect(201);
    await client.get('/course/art/prior').expect(200);
    await client
      .post('/course/quest/5')
      .send({ moves: [0] })
      .expect(403);
    const originalKey = env.STRIPE_SECRET_KEY;
    const originalPrice = env.STRIPE_PRICE_ID;
    env.STRIPE_PRICE_ID = 'price_example';
    env.STRIPE_SECRET_KEY = 'rk_test_example';
    const store = app.get(CourseStore);
    const owner = (await store.byEmail(profile.email))!.id;
    await request(app.getHttpServer()).post('/course/checkout').send({}).expect(401);
    await request(app.getHttpServer()).get('/course/quest/11').expect(404);
    await client.get('/course/quest/11').expect(403);
    let paid = false;
    const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      return Promise.resolve(
        Response.json({
          id: 'checkout-example',
          url: 'https://checkout.stripe.com/example',
          status: paid ? 'complete' : 'open',
          payment_status: paid ? 'paid' : 'unpaid',
          client_reference_id: owner,
          amount_total: 2900,
          currency: 'eur',
        }),
      );
    });
    try {
      env.STRIPE_SECRET_KEY = 'prod_example';
      await client.post('/course/checkout').send({}).expect(503);
      env.STRIPE_SECRET_KEY = 'pk_test_example';
      await client.post('/course/checkout').send({}).expect(503);
      expect(mock).not.toHaveBeenCalled();
      env.STRIPE_SECRET_KEY = 'rk_test_example';
      await client.post('/course/checkout').send({}).expect(201);
      expect(mock.mock.calls[0][1]?.method).toBe('POST');
      const params = mock.mock.calls[0][1]?.body as URLSearchParams;
      expect(params.get('invoice_creation[enabled]')).toBe('true');
      expect(params.get('automatic_tax[enabled]')).toBe('true');
      expect(params.get('invoice_creation[invoice_data][metadata][learner]')).toBe(owner);
      expect(params.get('invoice_creation[invoice_data][metadata][laerred_product]')).toBe(
        'lantern-guild',
      );
      expect(params.get('customer_email')).toBe(profile.email);
      expect(params.get('line_items[0][price]')).toBe('price_example');
      expect((await store.byEmail(profile.email))?.checkout).toBe('checkout-example');
      await client.post('/course/checkout').send({}).expect(201);
      expect(mock.mock.calls[1][1]?.method).toBe('GET');
      await client
        .get('/course/me')
        .expect(200)
        .expect((r) =>
          expect(r.body).toMatchObject({ account: { paid: false, completed: [0, 1, 2, 6] } }),
        );
      mock.mockRejectedValueOnce(new Error('Stripe unavailable'));
      await client.post('/course/reconcile').send({}).expect(503);
      await client
        .get('/course/me')
        .expect(200)
        .expect((r) =>
          expect(r.body).toMatchObject({ paymentPending: true, account: { name: profile.name } }),
        );
      paid = true;
      await client
        .post('/course/reconcile')
        .send({})
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ account: { paid: true } }));
      for (let id = 8; id <= 13; id++)
        await client.get('/course/quest/' + id).expect([9, 11].includes(id) ? 200 : 403);
      await client.get('/course/quest/5').expect(403);
      await client
        .post('/course/quest/3')
        .send({ moves: [0] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
      await client
        .post('/course/quest/3')
        .send({ moves: [1, 1] })
        .expect(201);
      await client
        .post('/course/quest/4')
        .send({ moves: [0, 1, 3] })
        .expect(201);
      await client
        .post('/course/quest/7')
        .send({ moves: [0, 2] })
        .expect(201);
      await client
        .get('/course/quest/5')
        .expect(200)
        .expect((r) => {
          expect(r.body).toMatchObject({ encounter: { phase: 0, title: 'Seal of witness' } });
          expect(JSON.stringify(r.body)).not.toContain('win":');
        });
      await client
        .post('/course/quest/5/play')
        .send({ moves: [0] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ phase: 0 }));
      await client
        .post('/course/quest/5/play')
        .send({ moves: [1] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ phase: 1 }));
      const final = await client
        .post('/course/quest/5')
        .send({ moves: [1, 2, 0, 1, 0] })
        .expect(201);
      const {
        account: { seal },
      } = final.body as { account: { seal: string } };
      await request(app.getHttpServer())
        .get('/course/certificate/' + seal)
        .expect(200)
        .expect((r) => expect(r.body).toMatchObject({ seal, name: profile.name }));
      const second = request.agent(app.getHttpServer());
      await second
        .post('/course/auth/login')
        .send(profile)
        .expect(201)
        .expect((r) =>
          expect(r.body).toMatchObject({ account: { seal, completed: [0, 1, 2, 3, 4, 5, 6, 7] } }),
        );
    } finally {
      mock.mockRestore();
      env.STRIPE_SECRET_KEY = originalKey;
      env.STRIPE_PRICE_ID = originalPrice;
    }
  });
  it('grades all eight guest encounters and merges a named certificate without membership', async () => {
    const guest = request.agent(app.getHttpServer());
    for (const [id, moves] of [
      [0, [1, 2, 0]],
      [1, [0, 2]],
      [2, [0, 1]],
      [6, [1]],
      [3, [1, 1]],
      [4, [0, 1, 3]],
      [7, [0, 2]],
      [5, [1, 2, 0, 1, 0]],
    ] as const) {
      if ([3, 4, 7, 5].includes(id)) {
        await guest.get('/course/quest/' + id).expect(200);
        await guest
          .post('/course/quest/' + id + '/play')
          .send({ moves: [] })
          .expect(201);
      }
      await guest
        .post('/course/quest/' + id)
        .send({ moves })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: true, account: null }));
    }
    const result = await guest
      .post('/course/auth/register')
      .send({
        email: 'finisher@example.test',
        name: 'Finisher',
        password: 'example-password',
        answers: [1, 2, 0, 3, 1, 1, 1, 1],
      })
      .expect(201);
    const { account } = result.body as { account: { seal: string } };
    expect(account).toMatchObject({ paid: false, completed: [0, 1, 2, 3, 4, 5, 6, 7] });
    expect(account.seal).toBeNull();
    const graded = await guest
      .post('/course/quest/5')
      .send({ moves: [1, 2, 0, 1, 0] })
      .expect(201);
    await guest.get('/course/certificate/' + accountOf(graded).seal).expect(200);
  });
  it('keeps separate authentication budgets for learners behind one frontend', async () => {
    const client = request(app.getHttpServer());
    for (let i = 0; i < 20; i++)
      await client
        .post('/course/auth/login')
        .send({ email: 'absent@example.test', password: 'example-password' })
        .expect(401);
    await client
      .post('/course/auth/login')
      .send({ email: 'absent@example.test', password: 'example-password' })
      .expect(429);
    await client
      .post('/course/auth/register')
      .send({ email: 'other@example.test', name: 'Other', password: 'example-password' })
      .expect(201);
  });
  it('returns first account completion timestamps and preserves them on replay and login merge', async () => {
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'journal-account@example.test',
      name: 'Journal Account',
      password: 'example-password',
    };
    await client
      .post('/course/auth/register')
      .send(profile)
      .expect(201)
      .expect((r) =>
        expect(r.body).toMatchObject({ account: { completed: [], completionDates: {} } }),
      );
    await client
      .post('/course/quest/0')
      .send({ moves: [] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: {} } }));
    const before = Date.now();
    const first = await client
      .post('/course/quest/0')
      .send({ moves: [1, 2, 0] })
      .expect(201);
    const date = (first.body as { account: { completionDates: Record<number, string> } }).account
      .completionDates[0];
    expect(new Date(date).toISOString()).toBe(date);
    expect(Date.parse(date)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(date)).toBeLessThanOrEqual(Date.now());
    await client
      .post('/course/quest/0')
      .send({ moves: [1, 2, 0] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: { 0: date } } }));
    await client
      .post('/course/auth/login')
      .send({ ...profile, answers: [1], completionDates: ['2026-01-01T00:00:00.000Z'] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: { 0: date } } }));
    await client
      .get('/course/me')
      .expect(200)
      .expect((r) =>
        expect(r.body).toMatchObject({ account: { completed: [0], completionDates: { 0: date } } }),
      );
  });
  it('merges guest dates by quest order while keeping null and omitted dates unknown', async () => {
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'journal-guest@example.test',
      name: 'Journal Guest',
      password: 'example-password',
    };
    const date = '2026-01-01T12:00:00.000Z';
    const expected = { 0: date, 1: null, 2: date, 6: date, 3: null };
    await client
      .post('/course/auth/register')
      .send({
        ...profile,
        answers: [1, 2, 0, 3, 1],
        completionDates: [date, null, date, date],
      })
      .expect(201)
      .expect((r) =>
        expect(r.body).toMatchObject({
          account: { completed: [0, 1, 2, 3, 6], completionDates: expected },
        }),
      );
    await client
      .post('/course/auth/login')
      .send({
        ...profile,
        answers: [1, 2, 0, 3, 1],
        completionDates: Array<string>(5).fill('2026-01-02T12:00:00.000Z'),
      })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: expected } }));
    await client
      .post('/course/quest/1')
      .send({ moves: [0, 2] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: expected } }));
  });
  it('rejects malformed, non-UTC, future, and oversized completion date arrays before auth', async () => {
    const client = request(app.getHttpServer());
    for (const completionDates of [
      ['not-a-date'],
      ['2026-02-30T12:00:00.000Z'],
      ['2026-01-01'],
      ['2026-01-01T12:00:00+01:00'],
      [new Date(Date.now() + 3600000).toISOString()],
      Array<null>(9).fill(null),
      [123],
    ]) {
      for (const mode of ['register', 'login'])
        await client
          .post('/course/auth/' + mode)
          .send({
            email: 'journal-invalid@example.test',
            name: 'Invalid',
            password: 'example-password',
            answers: [1],
            completionDates,
          })
          .expect(400);
    }
    expect(await app.get(CourseStore).byEmail('journal-invalid@example.test')).toBeUndefined();
  });
  it('authenticates and deduplicates death reports, enforcing cooldown on GET, play, and answers', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2026-12-10T09:00:00.000Z');
    try {
      const client = request.agent(app.getHttpServer()),
        event = randomUUID(),
        now = Date.now();
      await client.post('/course/quest/3/death').send({ event }).expect(401);
      await client
        .post('/course/auth/register')
        .send({
          email: 'cooldown@example.test',
          name: 'Cooldown',
          password: 'example-password',
          answers: [1, 2, 0],
        })
        .expect(201);
      await client.post('/course/quest/5/death').send({ event }).expect(403);
      await client.post('/course/quest/104/death').send({ event }).expect(404);
      await client.post('/course/quest/3/death').send({ event: 'invalid' }).expect(400);
      await client
        .post('/course/quest/3')
        .send({ moves: [] })
        .expect(201)
        .expect((r) => expect(accountOf(r).deathCounts).toEqual({}));
      await client
        .post('/course/quest/3/death')
        .send({ event })
        .expect(201)
        .expect((r) =>
          expect(accountOf(r)).toMatchObject({
            deathCounts: { 3: 1 },
            respawnAt: { 3: now + 30000 },
            completed: [0, 1, 2],
            seal: null,
          }),
        );
      vi.setSystemTime(now + 10000);
      await client
        .post('/course/quest/3/death')
        .send({ event })
        .expect(201)
        .expect((r) =>
          expect(accountOf(r)).toMatchObject({
            deathCounts: { 3: 1 },
            respawnAt: { 3: now + 30000 },
          }),
        );
      await client
        .get('/course/quest/3')
        .expect(429)
        .expect((r) =>
          expect((r.body as { message: string }).message).toContain('respawn cooldown'),
        );
      await client.post('/course/quest/3/play').send({ moves: [] }).expect(429);
      await client
        .post('/course/quest/3')
        .send({ moves: [1, 1] })
        .expect(429);
      await client.get('/course/quest/4').expect(200);
      vi.setSystemTime(now + 30000);
      await client
        .get('/course/me')
        .expect(200)
        .expect((r) => expect(accountOf(r).respawnAt).toEqual({}));
      await client.get('/course/quest/3').expect(200);
      await client.post('/course/quest/3/play').send({ moves: [] }).expect(201);
      await client
        .post('/course/quest/3')
        .send({ moves: [1, 1] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: true }));
    } finally {
      vi.useRealTimers();
    }
  });
  it('imports guest deaths on registration and login independently of completion, with active cooldown', async () => {
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'import-deaths@example.test',
      name: 'Import',
      password: 'example-password',
    };
    const event = randomUUID(),
      at = new Date().toISOString();
    const deaths = { 0: [{ event, at }], 5: [{ event: randomUUID(), at: '2026-01-01T00:00:00Z' }] };
    await client
      .post('/course/auth/register')
      .send({ ...profile, deaths })
      .expect(201)
      .expect((r) =>
        expect(accountOf(r)).toMatchObject({
          completed: [],
          deathCounts: { 0: 1, 5: 1 },
          respawnAt: { 0: Date.parse(at) + 30000 },
        }),
      );
    await client
      .post('/course/auth/login')
      .send({ ...profile, deaths })
      .expect(201)
      .expect((r) => expect(accountOf(r).deathCounts).toEqual({ 0: 1, 5: 1 }));
    await client
      .post('/course/quest/0')
      .send({ moves: [1, 2, 0] })
      .expect(429);
  });
  it('rejects invalid guest death keys, UUIDs, UTC dates, future timestamps, and array sizes before auth', async () => {
    const client = request(app.getHttpServer()),
      event = randomUUID(),
      at = new Date().toISOString();
    for (const deaths of [
      { 8: [{ event, at }] },
      { '01': [{ event, at }] },
      { '-1': [] },
      { 0: [{ event: 'invalid', at }] },
      { 0: [{ event, at: '2026-02-30T00:00:00Z' }] },
      { 0: [{ event, at: '2026-01-01T00:00:00+01:00' }] },
      { 0: [{ event, at: new Date(Date.now() + 3600000).toISOString() }] },
      { 0: Array<{ event: string; at: string }>(1001).fill({ event, at }) },
    ]) {
      for (const mode of ['register', 'login'])
        await client
          .post('/course/auth/' + mode)
          .send({
            email: 'invalid-deaths@example.test',
            name: 'Invalid',
            password: 'example-password',
            deaths,
          })
          .expect(400);
    }
    expect(await app.get(CourseStore).byEmail('invalid-deaths@example.test')).toBeUndefined();
  });
  it('supports shuffled boss play and full-sequence grading for guests and accounts', async () => {
    const guest = request(app.getHttpServer()),
      order = [4, 2, 3, 0, 1],
      moves = [0, 0, 1, 1, 2];
    await guest
      .get('/course/quest/5')
      .expect(200)
      .expect((r) =>
        expect(r.body).toMatchObject({
          encounter: {
            title: 'Seal of witness',
            order: [0, 1, 2, 3, 4],
            failed: false,
          },
        }),
      );
    await guest
      .post('/course/quest/5/play')
      .send({ moves: [], order })
      .expect(201)
      .expect((r) =>
        expect(r.body).toMatchObject({
          order,
          phase: 0,
          failed: false,
          lines: [expect.stringContaining('The Prior steps under the arch')],
        }),
      );
    await guest
      .post('/course/quest/5/play')
      .send({ moves: [1], order })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ order, phase: 0, failed: true }));
    await guest
      .post('/course/quest/5/play')
      .send({ moves: moves.slice(0, 4), order })
      .expect(201)
      .expect((r) => {
        const frame = r.body as Frame;
        expect(frame.title).toBe('Seal of judgment');
        expect(frame.progress).toBe('Judgment 5 of 5');
        expect(frame.actions.every((action) => action.submit)).toBe(true);
      });
    for (const attempt of [moves.slice(0, 4), [1, 2, 0, 1, 0]])
      await guest
        .post('/course/quest/5')
        .send({ moves: attempt, order })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
    await guest
      .post('/course/quest/5')
      .send({ moves, order })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ correct: true }));
    for (const invalid of [
      [],
      [0, 1, 2, 3, 3],
      [0, 1, 2, 3, 5],
      [0, 1, 2, 3, 4.5],
      [0, 1, 2, 3, 4, 5],
      ['0', 1, 2, 3, 4],
    ]) {
      for (const suffix of ['', '/play'])
        await guest
          .post('/course/quest/5' + suffix)
          .send({ moves, order: invalid })
          .expect(400);
    }
    const client = request.agent(app.getHttpServer());
    await client
      .post('/course/auth/register')
      .send({
        email: 'boss-order@example.test',
        name: 'Boss Order',
        password: 'example-password',
        answers: [1, 2, 0, 3, 1, 1, 1],
      })
      .expect(201);
    await client
      .post('/course/quest/5')
      .send({ moves: moves.slice(0, 4), order })
      .expect(201)
      .expect((r) => expect(accountOf(r).seal).toBeNull());
    await client
      .post('/course/quest/5')
      .send({ moves, order })
      .expect(201)
      .expect((r) => {
        expect(r.body).toMatchObject({ correct: true });
        expect(accountOf(r).seal).toBeTruthy();
      });
  });
});
