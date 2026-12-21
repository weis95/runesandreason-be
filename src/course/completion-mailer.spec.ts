import { expect, it, vi } from 'vitest';
import { testStore } from '../../test/database.js';
import { env } from '../config/env.config.js';
import { CompletionMailer } from './completion-mailer.js';

it('keeps the first rescue ending in the letter when a replay happens before a retry', async () => {
  const store = await testStore();
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const learner = await store.create('graduate@example.test', 'Raven', 'hash', 'salt');
    await store.db.run(
      'UPDATE learners SET voyage=$1 WHERE id=$2',
      JSON.stringify({ ending: 'The last shift', endings: ['The last shift'] }),
      learner.id,
    );
    await store.db.run('INSERT INTO completion_emails(learner) VALUES($1)', learner.id);
    await mailer.deliverNext();
    await store.db.run(
      'UPDATE learners SET voyage=$1 WHERE id=$2',
      JSON.stringify({
        ending: 'Eight lights at dawn',
        endings: ['The last shift', 'Eight lights at dawn'],
      }),
      learner.id,
    );
    await store.db.exec('UPDATE completion_emails SET retry_at=0');
    await mailer.deliverNext();
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(2);
    const first = send.mock.calls[0][1];
    const retry = send.mock.calls[1][1];
    expect(first?.headers).toEqual(retry?.headers);
    expect(first?.body).toEqual(retry?.body);
    if (typeof retry?.body !== 'string') throw new Error('Expected JSON email body');
    const mail = JSON.parse(retry.body) as {
      to: string;
      reply_to: string;
      text: string;
      html: string;
    };
    expect(mail.to).toBe(learner.email);
    expect(mail.reply_to).toBe('support@runeandreason.com');
    expect(mail.text).toContain(learner.name);
    for (const body of [mail.html, mail.text]) {
      expect(body).toContain('The last shift');
      expect(body).toContain('pilot reaches the tower');
      expect(body).not.toContain('Eight lights at dawn');
    }
    expect(mail.text).toContain('104 stars');
    expect(mail.text).toContain(new URL('/', env.SITE_URL).href);
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});

it('welcomes a newly paid member once with inline game art and an Atlas link', async () => {
  const store = await testStore();
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const member = await store.create('guild@example.test', 'Ash <Rune>', 'hash', 'salt');
    await mailer.deliverNext();
    expect(send).not.toHaveBeenCalled();

    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', member.id);
    await Promise.all([mailer.deliverNext(), new CompletionMailer(store).deliverNext()]);
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', member.id);
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(1);
    const body = send.mock.calls[0][1]?.body;
    if (typeof body !== 'string') throw new Error('Expected a JSON email body');
    const payload = JSON.parse(body) as {
      to: string;
      from: string;
      html: string;
      text: string;
      attachments: { content_id: string; content: string }[];
    };
    expect(payload.to).toBe(member.email);
    expect(payload.html).toContain('Ash &lt;Rune&gt;');
    expect(payload.from).toBe('Rune & Reason <guild@example.test>');
    expect(payload.html).toContain('cid:observatory');
    for (const body of [payload.text, payload.html]) {
      expect(body).toContain('96 quests');
      expect(body).toContain('gateway');
      expect(body).toContain('104 stars');
    }
    expect(payload.html + payload.text).not.toMatch(/invoice/i);
    expect(payload.text).toContain(new URL('/', env.SITE_URL).href);
    expect(payload.attachments[0].content_id).toBe('brand-rune');
    expect(Buffer.from(payload.attachments[0].content, 'base64').subarray(0, 8)).toEqual(
      Buffer.from('89504e470d0a1a0a', 'hex'),
    );
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});

it('retries the separate invoice email with the same PDF and deduplicates delivery', async () => {
  const store = await testStore();
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const pdf = 'https://pay.stripe.com/invoice/test/pdf';
    await store.db.run(
      'INSERT INTO guild_invoice_emails(invoice,recipient,number,pdf) VALUES($1,$2,$3,$4)',
      'in_test',
      'buyer@example.test',
      'TEST-001',
      pdf,
    );
    const mailer = new CompletionMailer(store);
    await mailer.deliverNext();
    await store.db.exec('UPDATE guild_invoice_emails SET retry_at=0');
    await mailer.deliverNext();
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(2);
    const request = send.mock.calls[0][1]!;
    expect(request.headers).toMatchObject({ 'Idempotency-Key': 'guild-invoice/in_test' });
    expect(send.mock.calls[1][1]?.body).toBe(request.body);
    if (typeof request.body !== 'string') throw Error('Expected email body');
    const payload = JSON.parse(request.body) as {
      to: string;
      text: string;
      html: string;
      attachments: unknown[];
    };
    expect(payload.to).toBe('buyer@example.test');
    expect(payload.text).toContain('TEST-001');
    for (const body of [payload.text, payload.html]) {
      expect(body).toContain('one-time payment');
      expect(body).toContain('€29.00 you already paid');
      expect(body).toMatch(/Balance[^€]*€0\.00/);
      expect(body).toContain('no renewal');
    }
    expect(payload.attachments).toContainEqual({
      filename: 'Lantern-Guild-TEST-001.pdf',
      path: pdf,
    });
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});

it('retries security alerts without exposing setup links or session details', async () => {
  const store = await testStore();
  const mailer = new CompletionMailer(store);
  const previous = { ...env };
  Object.assign(env, {
    ADMIN_ALERT_EMAIL: 'owner@example.test',
    RESEND_API_KEY: 'test',
    RECOVERY_FROM: 'guild@example.test',
  });
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const { issueSetup, recordOwnerEvent } = await import('./owner-setup.js');
    const token = await issueSetup(store.db, true);
    await mailer.deliverNext();
    await store.db.exec('UPDATE owner_audit SET retry_at=0 WHERE retry_at IS NOT NULL');
    await mailer.deliverNext();
    await recordOwnerEvent(store.db, 'registration');
    await mailer.deliverNext();
    await recordOwnerEvent(store.db, 'login');
    await recordOwnerEvent(store.db, 'login_failed');
    await mailer.deliverNext();
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(4);
    expect(send.mock.calls[0][1]).toMatchObject({
      body: send.mock.calls[1][1]?.body,
      headers: send.mock.calls[1][1]?.headers,
    });
    expect(send.mock.calls[1][1]?.body).toContain('passkey reset');
    expect(send.mock.calls[2][1]?.body).toContain('registered');
    expect(send.mock.calls[3][1]?.body).toContain('console unlocked');
    for (const [, options] of send.mock.calls) {
      expect(options?.body).toContain('owner@example.test');
      expect(options?.body).not.toContain(token);
    }
    expect(
      (await store.db.get('SELECT count(*) AS n FROM owner_audit WHERE sent_at IS NOT NULL'))?.n,
    ).toBe(3);
  } finally {
    Object.assign(env, previous);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});
