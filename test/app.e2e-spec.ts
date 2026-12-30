import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac, randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.config.js';
import type { Trail } from '../src/course/consequences.js';
import { CourseStore } from '../src/course/course.store.js';
import type { Frame } from '../src/course/encounter-frame.js';
import { explanations } from '../src/course/explain-content.js';
import { missionSolution, rememberDecision } from '../src/course/missions.js';
import { issueSetup } from '../src/course/owner-setup.js';
import { winningMoves } from '../src/course/quests.js';
import { SubmissionGuard } from '../src/security/submission.guard.js';
import { testStore } from './database.js';
import { testPasskey } from './passkey.js';

const accountOf = (response: { body: unknown }) =>
  (response.body as { account: Awaited<ReturnType<CourseStore['view']>> }).account;

async function cursor(client: ReturnType<typeof request.agent>) {
  const account = accountOf(await client.get('/course/me').expect(200));
  return { owner: account.id, revision: account.revision };
}

async function writeFor(client: ReturnType<typeof request.agent>) {
  const current = await cursor(client);
  return (path: string, body: object) => client.post(path).send({ ...body, ...current });
}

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
      .expect((r) => expect((r.body as { encounter: Frame }).encounter.mission?.total).toBe(3));
    await overview()
      .expect(200)
      .expect('Cache-Control', 'private, no-store')
      .expect((r) => {
        const data = r.body as { users: { learners: { reference: string }[] } };
        expect(data).not.toHaveProperty('visitors');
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

  it('saves the ship, bridge and finale with the correct payer and preserves earned stars', async () => {
    const client = request.agent(app.getHttpServer());
    const store = app.get(CourseStore);
    const email = 'ridge@example.test';
    const choose = { type: 'choose', key: 'tide0', value: 1, boat: 'Daybreak' };
    await client.post('/course/voyage').send(choose).expect(401);
    await client
      .post('/course/auth/register')
      .send({ email, name: 'Mara', password: 'example-password' })
      .expect(201);
    const id = (await store.byEmail(email))!.id;
    await (await writeFor(client))('/course/voyage', { ...choose }).expect(403);
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', id);
    const first = await cursor(client);
    await client
      .post('/course/voyage')
      .send({ ...choose, ...first, owner: randomUUID() })
      .expect(409);
    await client
      .post('/course/quest/0')
      .send({ ...first, owner: randomUUID(), moves: winningMoves[0] })
      .expect(409);
    expect(await store.progress(id)).toEqual([]);
    await client
      .post('/course/voyage')
      .send({ ...choose, ...first })
      .expect(201);
    await client
      .post('/course/voyage')
      .send({ ...choose, ...first, boat: 'Too late' })
      .expect(409);
    await client
      .post('/course/quest/0')
      .send({ ...first, moves: winningMoves[0] })
      .expect(409);
    await (await writeFor(client))('/course/voyage', { ...choose, key: 'guild28' }).expect(403);
    await (await writeFor(client))('/course/voyage', { type: 'rescue', key: 'survey' }).expect(403);
    const bridge = { type: 'bridge', key: 14031, moves: [0, 1, 2] };
    await (await writeFor(client))('/course/voyage', { ...bridge }).expect(403);
    await store.db.run('INSERT INTO progress(learner,quest) SELECT $1, generate_series(0,103)', id);
    await (await writeFor(client))('/course/voyage', { ...bridge, moves: [1] }).expect(400);
    await (await writeFor(client))('/course/voyage', { ...bridge }).expect(201);
    await (await writeFor(client))('/course/voyage', { type: 'rescue', key: 'count' }).expect(400);
    for (const key of [
      'listenMill',
      'listenHill',
      'listenReed',
      'west',
      'scout',
      'signal',
      'grey',
      'carry',
      'mill',
      'night',
      'count',
    ])
      await (
        await writeFor(client)
      )('/course/voyage', {
        type: 'rescue',
        key,
        proof: key === 'night' ? [0, 2, 1, 2] : key === 'count' ? [3, 1] : undefined,
      }).expect(201);
    await client
      .get('/course/me')
      .expect(200)
      .expect((r) =>
        expect(r.body).toMatchObject({
          account: {
            voyage: { boat: 'Daybreak', ending: 'The light on shore', finale: { boats: 0 } },
          },
        }),
      );
    expect(await store.progress(id)).toHaveLength(104);
  });
  it('carries one save from the first bell through all 104 quests with Forge last', async () => {
    const store = app.get(CourseStore);
    const client = request.agent(app.getHttpServer());
    const profile = {
      email: 'voyage-keeper@example.test',
      name: 'Keeper',
      password: 'example-password',
    };
    const fresh = accountOf(await client.post('/course/auth/register').send(profile).expect(201));
    let revision = fresh.revision;
    async function order(command: object) {
      const response = await client
        .post('/course/voyage')
        .send({ ...command, owner: fresh.id, revision })
        .expect(201);
      revision = (response.body as { revision: number }).revision;
    }
    const submit = async (q: number, moves = winningMoves[q]) => {
      const response = await client
        .post('/course/quest/' + q)
        .send({ moves, owner: fresh.id, revision, flare: q === 14, mark: 3 })
        .expect(201);
      expect(response.body).toMatchObject({ correct: true, explain: { quest: q } });
      const { explain } = response.body as { explain: { choices: string[] } };
      expect(explain.choices).toHaveLength(3);
      expect(Object.keys(explain).sort()).toEqual(['choices', 'quest', 'question']);
      revision = accountOf(response).revision;
      return accountOf(response);
    };
    for (const id of [0, 1, 6, 2, 7, 3, 4, 5]) await submit(id);
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', fresh.id);
    await order({ type: 'choose', key: 'tide0', boat: 'Morning', value: 0 });
    let account = accountOf(await client.get('/course/me').expect(200));
    const trail: Trail = { flares: [14] };
    for (const root of [13, 12, 11, 10, 9, 8]) {
      const first = 14 + (root - 8) * 15;
      for (const q of [root, ...Array.from({ length: 15 }, (_, i) => first + i)]) {
        expect(account.voyage?.finale).toBeUndefined();
        if (q === 15) {
          const rehearsal = await client
            .post('/course/quest/15/play')
            .send({ moves: [], inspect: [1, 1, 1, 0] })
            .expect(201);
          expect((rehearsal.body as Frame).message).toContain('Noon');
          expect(await store.progress(fresh.id)).not.toContain(15);
        }
        trail.choices = account.voyage?.choices;
        const moves = missionSolution(q, trail);
        account = await submit(q, moves);
        rememberDecision(trail, q, moves);
      }
      const chapter = 13 - root;
      expect(account.voyage?.decisions.filter((d) => d.boss !== undefined)).toHaveLength(
        chapter + 1,
      );
      expect(account.voyage?.decisions.filter((d) => d.threshold !== undefined)).toHaveLength(
        Math.min(6, chapter + 2),
      );
      await order({ type: 'choose', key: 'guild' + (first + 14), value: chapter % 2 });
    }
    expect(account.completed).toHaveLength(104);
    const letters = () =>
      store.db.all(
        'SELECT sent_at::int AS sent_at FROM completion_emails WHERE learner=$1',
        fresh.id,
      );
    expect(await letters()).toEqual([]);
    expect(account.voyage?.links).toHaveLength(6);
    expect(account.voyage?.finale?.used).toBe(0);
    expect(Object.keys(account.voyage!.records)).toHaveLength(96);
    expect(account.voyage?.records[28]).toHaveLength(3);
    const replay = await submit(26, [2, 1]);
    expect(replay.completionDates[26]).toEqual(account.completionDates[26]);
    expect(replay.voyage?.records[26][0].choice).toContain('Fivefold');
    expect(replay.seal).toBe(account.seal);
    expect(replay.flares).toEqual([14]);
    expect(replay).toMatchObject({ marks: { 0: 3, 14: 2 } });
    expect(replay.voyage?.records[14][0].technical).toContain('self-supervised training');
    const changed = await client
      .post('/course/quest/28/play')
      .send({ moves: winningMoves[28].slice(0, winningMoves[28].indexOf(6) + 1) })
      .expect(201);
    expect((changed.body as Frame).mission?.index).toBe(1);
    expect(replay.voyage?.records[28]).toEqual(account.voyage?.records[28]);
    for (const key of [
      'listenMill',
      'listenHill',
      'listenReed',
      trail.decisions?.[38] === trail.decisions?.[54] ? 'west' : 'east',
      'scout',
      'repair',
      'signal',
      'grey',
      'lift',
      'mill',
      'night',
      'count',
    ])
      await order({
        type: 'rescue',
        key,
        proof:
          key === 'repair'
            ? [0, 1, trail.decisions?.[38] === trail.decisions?.[54] ? 4 : 2, 3]
            : key === 'night'
              ? [0, 2, 2, 1]
              : key === 'count'
                ? [0, trail.decisions?.[38] === trail.decisions?.[54] ? 1 : 4]
                : undefined,
      });
    const restored = accountOf(await client.get('/course/me').expect(200));
    expect(restored.voyage?.ending).toBe('The last shift');
    expect(await letters()).toEqual([{ sent_at: null }]);
    await store.db.run('UPDATE completion_emails SET sent_at=1 WHERE learner=$1', fresh.id);
    await order({ type: 'rescue', key: 'rewind' });
    await order({
      type: 'rescue',
      key: 'count',
      proof: [0, trail.decisions?.[38] === trail.decisions?.[54] ? 1 : 4],
    });
    expect(await letters()).toEqual([{ sent_at: 1 }]);
    expect(restored.voyage?.boat).toBe('Morning');
    expect(restored.voyage?.choices.guild28).toBe(1);
  }, 30000);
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
    for (const id of [28, 43, 58, 73, 88, 103]) {
      const path = '/course/quest/' + id;
      await client.get(path).expect(403);
      for (const parent of [id - 2, id - 1])
        await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,$2)', owner, parent);
      await client.get(path).expect(403);
      const gateway = [5, 1, 3, 0, 4, 7][(id - 28) / 15];
      await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,$2)', owner, gateway);
      // Leave earlier mistakes unresolved to check that each boss picks its own district.
      const review = '/course/explain/' + (id - 1);
      const question = await client.get(review).expect(200);
      const wrong = explanations[id - 1].choices.find((c) => c.contrast)!.text;
      const choice = (question.body as { choices: string[] }).choices.indexOf(wrong);
      await client
        .post(review)
        .send({ owner, choice, day: new Date().toISOString().slice(0, 10) })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
      const start = await client.get(path).expect(200);
      expect(start.body).toMatchObject({ challenge: { quest: id - 1 } });
      let frame = (start.body as { encounter: Frame }).encounter;
      expect(frame.mission?.total).toBe(3);
      const moves = winningMoves[id];
      for (const [i, move] of moves.entries()) {
        if (move !== 6) continue;
        const prefix = moves.slice(0, i + 1);
        frame = (
          await client
            .post(path + '/play')
            .send({ moves: prefix })
            .expect(201)
        ).body as Frame;
        expect(frame.mission?.prefix).toEqual(prefix);
        await (
          await writeFor(client)
        )(path, { moves: prefix })
          .expect(201)
          .expect((r) => expect(r.body).toMatchObject({ correct: false }));
      }
      expect(frame.mission?.index).toBe(2);
      expect(await store.progress(owner)).not.toContain(id);
      await (
        await writeFor(client)
      )(path, { moves })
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
      const message = JSON.parse(init.body) as { text: string; html: string; to: string };
      expect(message.to).toBe(email);
      const link = new URL(message.text.match(/https?:\/\/[^\s]+/)![0]);
      expect(link.origin).toBe(new URL(env.SITE_URL).origin);
      expect(link.pathname).toBe('/recover');
      token = link.hash.slice(1);
      expect(message.html).toContain(`href="${link.href}"`);
      expect(message.html).not.toContain(`>${link.href}`);
      expect(message.html).toContain('30 minutes');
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
  it('has no visitor or campaign collection routes', async () => {
    const client = request(app.getHttpServer());
    await client.post('/course/analytics/view').send({}).expect(404);
    await client.post('/course/analytics/campaign').send({}).expect(404);
  });

  it('keeps the watch, schedules reviews and stops reminders with one click', async () => {
    const client = request.agent(app.getHttpServer());
    await client
      .post('/course/auth/register')
      .send({
        email: 'watch-e2e@example.test',
        name: 'Watch',
        password: 'example-password',
        answers: [],
      })
      .expect(201);
    const day = new Date().toISOString().slice(0, 10);
    const { owner } = await cursor(client);
    await client
      .post('/course/watch')
      .send({ owner: randomUUID(), kind: 'remind', remind: true, offset: 60 })
      .expect(409);
    await client.post('/course/watch').send({ owner, kind: 'quest', day, quest: 0 }).expect(403);
    await (
      await writeFor(client)
    )('/course/quest/0', { moves: winningMoves[0], mark: 3 }).expect(201);
    const kept = await client
      .post('/course/watch')
      .send({ owner, kind: 'quest', day, quest: 0, gold: true })
      .expect(201);
    expect(kept.body).toMatchObject({ rhythm: { count: 1, embers: 2 }, spent: 0 });
    await client
      .post('/course/watch')
      .send({ owner, kind: 'quest', day: 'today', quest: 0 })
      .expect(400);
    await client.post('/course/watch').send({ owner, kind: 'quest', day, quest: 500 }).expect(400);
    const on = await client
      .post('/course/watch')
      .send({ owner, kind: 'remind', remind: true, offset: 60 })
      .expect(201);
    const stop = (on.body as { rhythm: { stop: string } }).rhythm.stop;
    const id = accountOf(await client.get('/course/me').expect(200)).id;
    expect(accountOf(await client.get('/course/me')).rhythm).toMatchObject({
      remind: true,
      offset: 60,
    });
    const page = await request(app.getHttpServer())
      .get('/course/reminders/stop')
      .query({ learner: id, token: 'a'.repeat(32) })
      .expect(200);
    expect(page.text).toContain('Watch reminders stopped');
    expect(accountOf(await client.get('/course/me')).rhythm.remind).toBe(true);
    await request(app.getHttpServer())
      .post('/course/reminders/stop')
      .query({ learner: id, token: stop })
      .send('List-Unsubscribe=One-Click')
      .expect(200);
    expect(accountOf(await client.get('/course/me')).rhythm.remind).toBe(false);
    const week = await client.get('/course/guild-week').expect(200);
    expect(week.body).toMatchObject({ goal: 50, mine: 1 });
    expect((week.body as { stars: number }).stars).toBeGreaterThanOrEqual(1);
    const anonymous = await request(app.getHttpServer()).get('/course/guild-week').expect(200);
    expect(Object.keys(anonymous.body as object).sort()).toEqual(['goal', 'stars', 'start']);
  });
  it('keeps the leaderboard and signup hidden while public rankings are paused', async () => {
    const client = request(app.getHttpServer());
    await client.get('/course/board').expect(404);
    await client.post('/course/board/name').send({ name: 'Nova' }).expect(404);
    expect((await client.get('/course/me')).body).not.toHaveProperty('leaderboard');
  });
  it('serves prompts for completed quests and grades missed principles during boss fights', async () => {
    const guest = request(app.getHttpServer());
    await guest.get('/course/explain/8').expect(404);
    const free = await guest.get('/course/explain/0').expect(200);
    expect(free.body).not.toHaveProperty('right');
    const client = request.agent(app.getHttpServer());
    await client
      .post('/course/auth/register')
      .send({
        email: 'principles-e2e@example.test',
        name: 'Iris',
        password: 'example-password',
        answers: [],
      })
      .expect(201);
    await client.get('/course/explain/8').expect(403);
    await client.get('/course/explain/0').expect(403);
    const day = new Date().toISOString().slice(0, 10);
    for (const id of [0, 1, 2, 6, 3, 4, 7]) {
      const res = await (
        await writeFor(client)
      )('/course/quest/' + id, { moves: winningMoves[id], day, mark: 3 }).expect(201);
      expect(res.body).toMatchObject({
        explain: { quest: id },
        account: { rhythm: { last: day } },
      });
    }
    const { owner } = await cursor(client);
    const question = await client.get('/course/explain/0').expect(200);
    const choices = (question.body as { choices: string[] }).choices;
    const choice = choices.findIndex((c) => !c.startsWith('The bell followed'));
    await client.post('/course/explain/0').send({ owner, choice, day: '2001-01-01' }).expect(400);
    await client.post('/course/explain/0').send({ owner: randomUUID(), choice, day }).expect(409);
    const wrong = await client.post('/course/explain/0').send({ owner, choice, day }).expect(201);
    expect(wrong.body).toMatchObject({ correct: false, weak: [0], ember: false });
    const fight = await client.get('/course/quest/5').expect(200);
    const challenge = (fight.body as { challenge: { quest: number; choices: string[] } }).challenge;
    expect(challenge.quest).toBe(0);
    expect(challenge.choices.every((text) => !choices.includes(text))).toBe(true);
    expect(challenge).not.toHaveProperty('reflection');
    expect(challenge).not.toHaveProperty('principle');
    const counter = {
      owner,
      day,
      boss: 5,
      choice: challenge.choices.findIndex((c) => c.startsWith('Which calendar')),
    };
    const right = await client.post('/course/explain/0').send(counter).expect(201);
    expect(right.body).toMatchObject({ guard: true, weak: [], explained: [0], ember: false });
    await client.post('/course/explain/0').send(counter).expect(409);
    expect((await client.get('/course/quest/5')).body).not.toHaveProperty('challenge');
    expect(accountOf(await client.get('/course/me'))).toMatchObject({ weak: [], explained: [0] });
  });
  it('lists only opted-in players by chosen name on the board', async () => {
    const previous = env.LEADERBOARD_ENABLED;
    env.LEADERBOARD_ENABLED = 'true';
    try {
      const client = request.agent(app.getHttpServer());
      await client
        .post('/course/auth/register')
        .send({
          email: 'board-e2e@example.test',
          name: 'Private Person',
          password: 'example-password',
          answers: [],
        })
        .expect(201);
      await request(app.getHttpServer())
        .post('/course/board/name')
        .send({ name: 'Nova' })
        .expect(401);
      await (
        await writeFor(client)
      )('/course/quest/0', { moves: winningMoves[0], mark: 3 }).expect(201);
      let board = await client.get('/course/board').expect(200);
      expect(board.body).toMatchObject({
        period: 'week',
        you: { name: null, points: 1, place: null },
      });
      for (const name of ['ab', '<script>', 'x'.repeat(21), 'http://a.b', ' ', 'a@b.cd'])
        await client.post('/course/board/name').send({ name }).expect(400);
      // Mixed alphabets are refused so look-alike names cannot impersonate a player.
      await client.post('/course/board/name').send({ name: 'N\u043eva' }).expect(400);
      // Full-width letters fold to plain letters before the name is stored.
      await client.post('/course/board/name').send({ name: '\uff2eova Star' }).expect(201);
      expect((await client.get('/course/board').expect(200)).body).toMatchObject({
        you: { name: 'Nova Star' },
      });
      await client.post('/course/board/name').send({ name: '  Nova Star ' }).expect(201);
      board = await client.get('/course/board?period=all').expect(200);
      expect(board.body).toMatchObject({
        period: 'all',
        you: { name: 'Nova Star', points: 1, place: 1 },
      });
      const anonymous = await request(app.getHttpServer()).get('/course/board').expect(200);
      expect(JSON.stringify(anonymous.body)).not.toMatch(/Private|board-e2e|@/);
      expect((anonymous.body as { top: { name: string }[] }).top.map((r) => r.name)).toContain(
        'Nova Star',
      );
      await client.post('/course/board/name').send({ name: null }).expect(201);
      const after = await request(app.getHttpServer()).get('/course/board').expect(200);
      expect((after.body as { top: { name: string }[] }).top.map((r) => r.name)).not.toContain(
        'Nova Star',
      );
    } finally {
      env.LEADERBOARD_ENABLED = previous;
    }
  });
  it('binds familiar errands to the signed-in player and keeps the answer hidden', async () => {
    const register = async (email: string) => {
      const agent = request.agent(app.getHttpServer());
      await agent
        .post('/course/auth/register')
        .send({ email, name: 'Fam', password: 'example-password', answers: [] })
        .expect(201);
      return agent;
    };
    const ada = await register('fam-ada@example.test');
    const eve = await register('fam-eve@example.test');
    const anonymous = request(app.getHttpServer());
    await anonymous.get('/course/familiars').expect(401);
    await anonymous.post('/course/familiars/send').send({}).expect(401);
    await (await writeFor(ada))('/course/quest/0', { moves: winningMoves[0] }).expect(201);
    const adaId = accountOf(await ada.get('/course/me')).id;
    const eveId = accountOf(await eve.get('/course/me')).id;
    const view = await ada.get('/course/familiars').expect(200);
    const offer = (view.body as { slots: { offer: { id: string; options: string[] } }[] }).slots[0]
      .offer;
    expect(JSON.stringify(view.body)).not.toMatch(/"(flaw|result|why|success)"/);
    expect(view.headers['cache-control']).toContain('no-store');
    const send = { slot: 0, errand: offer.id, choice: 0, hours: 0.25 };
    // Missing owner, another player's owner, or an offer the player does not have.
    await ada.post('/course/familiars/send').send(send).expect(400);
    await ada
      .post('/course/familiars/send')
      .send({ ...send, owner: eveId })
      .expect(409);
    await eve
      .post('/course/familiars/send')
      .send({ ...send, owner: eveId })
      .expect(409);
    await ada
      .post('/course/familiars/send')
      .send({ ...send, hours: 0.01, owner: adaId })
      .expect(400);
    await ada
      .post('/course/familiars/send')
      .send({ ...send, owner: adaId })
      .expect(201);
    // Eve cannot see or collect Ada's familiar, and Ada cannot collect early.
    const eveView = await eve.get('/course/familiars').expect(200);
    expect((eveView.body as { slots: { running?: unknown }[] }).slots[0].running).toBeUndefined();
    await eve.post('/course/familiars/collect').send({ slot: 0, owner: eveId }).expect(409);
    await eve.post('/course/familiars/collect').send({ slot: 0, owner: adaId }).expect(409);
    await ada.post('/course/familiars/collect').send({ slot: 0, owner: adaId }).expect(409);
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
    await (await writeFor(client))('/course/quest/5', { moves: [0] }).expect(403);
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
      await (
        await writeFor(client)
      )('/course/quest/3', { moves: [0] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
      await (await writeFor(client))('/course/quest/3', { moves: winningMoves[3] }).expect(201);
      await (await writeFor(client))('/course/quest/4', { moves: winningMoves[4] }).expect(201);
      await (await writeFor(client))('/course/quest/7', { moves: winningMoves[7] }).expect(201);
      await client
        .get('/course/quest/5')
        .expect(200)
        .expect((r) => {
          expect(r.body).toMatchObject({ encounter: { phase: 0, title: 'I · Corruption' } });
          expect(JSON.stringify(r.body)).not.toContain('win":');
        });
      await client
        .post('/course/quest/5/play')
        .send({ moves: [0] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ phase: 0 }));
      await client
        .post('/course/quest/5/play')
        .send({ moves: winningMoves[5].slice(0, 3) })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ phase: 1 }));
      const final = await (
        await writeFor(client)
      )('/course/quest/5', { moves: winningMoves[5] }).expect(201);
      const {
        account: { seal },
      } = final.body as { account: { seal: string } };
      await request(app.getHttpServer())
        .get('/course/certificate/' + seal)
        .expect(200)
        .expect((r) => {
          expect(r.body).toMatchObject({
            seal,
            name: profile.name,
            quests: [0, 1, 2, 3, 4, 5, 6, 7],
            mastered: null,
          });
          expect(Object.keys(r.body as object).sort()).toEqual([
            'issued',
            'mastered',
            'name',
            'quests',
            'seal',
          ]);
        });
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
    for (const id of [0, 1, 2, 6, 3, 4, 7, 5]) {
      const moves = winningMoves[id];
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
    const graded = await (
      await writeFor(guest)
    )('/course/quest/5', { moves: winningMoves[5] }).expect(201);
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
    await (
      await writeFor(client)
    )('/course/quest/0', { moves: [] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ account: { completionDates: {} } }));
    const before = Date.now();
    const first = await (
      await writeFor(client)
    )('/course/quest/0', { moves: winningMoves[0] }).expect(201);
    const date = (first.body as { account: { completionDates: Record<number, string> } }).account
      .completionDates[0];
    expect(new Date(date).toISOString()).toBe(date);
    expect(Date.parse(date)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(date)).toBeLessThanOrEqual(Date.now());
    await (
      await writeFor(client)
    )('/course/quest/0', { moves: winningMoves[0] })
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
    await (
      await writeFor(client)
    )('/course/quest/1', { moves: winningMoves[1] })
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
  it('authenticates and deduplicates death reports, allowing instant retries on GET, play, and answers', async () => {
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
      await (
        await writeFor(client)
      )('/course/quest/3', { moves: [] })
        .expect(201)
        .expect((r) => expect(accountOf(r).deathCounts).toEqual({}));
      await client
        .post('/course/quest/3/death')
        .send({ event })
        .expect(201)
        .expect((r) =>
          expect(accountOf(r)).toMatchObject({
            deathCounts: { 3: 1 },
            respawnAt: {},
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
            respawnAt: {},
          }),
        );
      await client.get('/course/quest/3').expect(200);
      await client.post('/course/quest/3/play').send({ moves: [] }).expect(201);
      await (await writeFor(client))('/course/quest/3', { moves: winningMoves[3] }).expect(201);
      await client.get('/course/quest/4').expect(200);
      vi.setSystemTime(now + 30000);
      await client
        .get('/course/me')
        .expect(200)
        .expect((r) => expect(accountOf(r).respawnAt).toEqual({}));
      await client.get('/course/quest/3').expect(200);
      await client.post('/course/quest/3/play').send({ moves: [] }).expect(201);
      await (
        await writeFor(client)
      )('/course/quest/3', { moves: winningMoves[3] })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: true }));
    } finally {
      vi.useRealTimers();
    }
  });
  it('imports guest deaths on registration and login independently of completion, without blocking a replay', async () => {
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
          respawnAt: {},
        }),
      );
    await client
      .post('/course/auth/login')
      .send({ ...profile, deaths })
      .expect(201)
      .expect((r) => expect(accountOf(r).deathCounts).toEqual({ 0: 1, 5: 1 }));
    await (await writeFor(client))('/course/quest/0', { moves: winningMoves[0] }).expect(201);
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
  it('grades all three seals for guests and accounts, rejecting old quizzes and invalid moves', async () => {
    const guest = request(app.getHttpServer()),
      moves = winningMoves[5];
    for (const phase of [0, 1, 2]) {
      await guest
        .post('/course/quest/5/play')
        .send({ moves: moves.slice(0, phase * 3) })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ phase, workshop: true, failed: false }));
    }
    await guest
      .post('/course/quest/5/play')
      .send({ moves: [0, 1, 6] })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ failed: true, phase: 0 }));
    for (const attempt of [moves.slice(0, 6), [1, 2, 0, 1, 0], [...moves, 1]])
      await guest
        .post('/course/quest/5')
        .send({ moves: attempt })
        .expect(201)
        .expect((r) => expect(r.body).toMatchObject({ correct: false }));
    await guest
      .post('/course/quest/5')
      .send({ moves })
      .expect(201)
      .expect((r) => expect(r.body).toMatchObject({ correct: true }));
    for (const body of [
      { moves, order: [] },
      { moves: [7] },
      { moves: Array<number>(13).fill(0) },
      { moves: [0.5] },
    ])
      for (const suffix of ['', '/play'])
        await guest
          .post('/course/quest/5' + suffix)
          .send(body)
          .expect(400);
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
    await (
      await writeFor(client)
    )('/course/quest/5', { moves: moves.slice(0, 4) })
      .expect(201)
      .expect((r) => expect(accountOf(r).seal).toBeNull());
    await (
      await writeFor(client)
    )('/course/quest/5', { moves })
      .expect(201)
      .expect((r) => {
        expect(r.body).toMatchObject({ correct: true });
        expect(accountOf(r).seal).toBeTruthy();
      });
  });
});
