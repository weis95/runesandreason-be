import { expect, it, vi } from 'vitest';
import { env } from '../config/env.config.js';
import { CompletionMailer } from './completion-mailer.js';
import { CourseStore } from './course.store.js';
import { winningMoves } from './quests.js';

it('queues the final quest once and retries failed mail without replaying the quest', async () => {
  const store = new CourseStore(':memory:');
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const learner = store.create('graduate@example.test', 'Raven', 'hash', 'salt');
    learner.paid = 1;
    const final = winningMoves.length - 1;
    for (let id = 0; id < final; id++)
      store.db.prepare('INSERT INTO progress(learner,quest) VALUES(?,?)').run(learner.id, id);
    store.answer(learner, final - 1, winningMoves[final - 1]);
    await mailer.deliverNext();
    expect(send).not.toHaveBeenCalled();
    store.answer(learner, final, winningMoves[final]);
    await mailer.deliverNext();
    store.db.exec('UPDATE completion_emails SET retry_at=0');
    await mailer.deliverNext();
    store.answer(learner, final, winningMoves[final]);
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(2);
    const first = send.mock.calls[0][1];
    const retry = send.mock.calls[1][1];
    expect(first?.headers).toEqual(retry?.headers);
    expect(first?.body).toEqual(retry?.body);
    if (typeof retry?.body !== 'string') throw new Error('Expected JSON email body');
    const mail = JSON.parse(retry.body) as { to: string; reply_to: string; text: string };
    expect(mail.to).toBe(learner.email);
    expect(mail.reply_to).toBe('support@runeandreason.com');
    expect(mail.text).toContain(learner.name);
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    store.onModuleDestroy();
  }
});

it('welcomes a newly paid member once with an inline guild seal and an Atlas link', async () => {
  const store = new CourseStore(':memory:');
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const member = store.create('guild@example.test', 'Ash <Rune>', 'hash', 'salt');
    await mailer.deliverNext();
    expect(send).not.toHaveBeenCalled();
    const activate = store.db.prepare('UPDATE learners SET paid=1 WHERE id=?');
    activate.run(member.id);
    await mailer.deliverNext();
    activate.run(member.id);
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(1);
    const body = send.mock.calls[0][1]?.body;
    if (typeof body !== 'string') throw new Error('Expected a JSON email body');
    const payload = JSON.parse(body) as {
      to: string;
      html: string;
      text: string;
      attachments: { content_id: string; content: string }[];
    };
    expect(payload.to).toBe(member.email);
    expect(payload.html).toContain('Ash &lt;Rune&gt;');
    expect(payload.html).toContain('cid:guild-lantern');
    expect(payload.html + payload.text).not.toMatch(/invoice/i);
    expect(payload.text).toContain(new URL('/', env.SITE_URL).href);
    expect(payload.attachments[0].content_id).toBe('guild-lantern');
    expect(Buffer.from(payload.attachments[0].content, 'base64').subarray(0, 8)).toEqual(
      Buffer.from('89504e470d0a1a0a', 'hex'),
    );
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    store.onModuleDestroy();
  }
});

it('retries the separate invoice email with the same PDF and deduplicates delivery', async () => {
  const store = new CourseStore(':memory:');
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const pdf = 'https://pay.stripe.com/invoice/test/pdf';
    store.db
      .prepare('INSERT INTO guild_invoice_emails(invoice,recipient,number,pdf) VALUES(?,?,?,?)')
      .run('in_test', 'buyer@example.test', 'TEST-001', pdf);
    const mailer = new CompletionMailer(store);
    await mailer.deliverNext();
    store.db.exec('UPDATE guild_invoice_emails SET retry_at=0');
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
      attachments: unknown[];
    };
    expect(payload.to).toBe('buyer@example.test');
    expect(payload.text).toContain('TEST-001');
    expect(payload.attachments).toContainEqual({ filename: 'in_test.pdf', path: pdf });
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    store.onModuleDestroy();
  }
});
