import { expect, it, vi } from 'vitest';
import { testStore } from '../../test/database.js';
import { env } from '../config/env.config.js';
import { CompletionMailer } from './completion-mailer.js';
import { winningMoves } from './quests.js';

const today = () => new Date().toISOString().slice(0, 10);

it('keeps the watch only for recorded quests and rekindles embers only from stored gold', async () => {
  const store = await testStore();
  try {
    const user = await store.create('watch@example.test', 'Watch', 'hash', 'salt');
    await expect(store.keep(user, { kind: 'quest', day: today(), quest: 0 })).rejects.toThrow(
      'Finish',
    );
    await store.answer(user, 0, winningMoves[0], false, undefined, 2);
    const first = await store.keep(user, { kind: 'quest', day: today(), quest: 0, gold: true });
    expect(first.rhythm).toMatchObject({ count: 1, embers: 2, last: today() });
    expect(first.earned).toBe(false);
    expect(first.rhythm.review).toEqual({ 0: [expect.any(String), 3] });
    await expect(store.keep(user, { kind: 'quest', day: '2020-01-01', quest: 0 })).rejects.toThrow(
      'date',
    );
    const omen = await store.keep(user, { kind: 'omen', day: today(), quest: 0, correct: true });
    expect(omen.rhythm.review).toEqual({ 0: [expect.any(String), 6] });
    expect((await store.view(user)).rhythm).toMatchObject({ count: 1 });
  } finally {
    await store.onModuleDestroy();
  }
});

it('rekindles at most one ember a day, only from gold earned today, however often it is asked', async () => {
  const store = await testStore();
  try {
    const user = await store.create('ember-cheat@example.test', 'Ember', 'hash', 'salt');
    const set = (embers: number) =>
      store.db.run(
        'UPDATE learners SET rhythm=$2 WHERE id=$1',
        user.id,
        JSON.stringify({ last: today(), count: 3, best: 3, embers, review: {} }),
      );
    // A bronze star claims gold through the request: no ember.
    await store.answer(user, 0, winningMoves[0], false, undefined, 1);
    await set(0);
    expect(
      (await store.keep(user, { kind: 'quest', day: today(), quest: 0, gold: true })).earned,
    ).toBe(false);
    // A real gold today rekindles one ember, and only once.
    await store.answer(user, 1, winningMoves[1], false, undefined, 3);
    for (let i = 0; i < 4; i++)
      await store.keep(user, { kind: 'quest', day: today(), quest: 1, gold: true });
    expect((await store.rhythm(user.id)).embers).toBe(1);
    // Gold from an earlier day does not count.
    await store.db.run(
      "UPDATE progress SET gold_at=now() - interval '3 days' WHERE learner=$1",
      user.id,
    );
    await set(0);
    expect((await store.keep(user, { kind: 'quest', day: today(), quest: 1 })).earned).toBe(false);
    // A flared gold claim is capped at silver and never counts as gold.
    await store.answer(user, 2, winningMoves[2], true, undefined, 4);
    expect((await store.keep(user, { kind: 'quest', day: today(), quest: 2 })).earned).toBe(false);
  } finally {
    await store.onModuleDestroy();
  }
});

it('adopts a guest watch only into an account without one', async () => {
  const store = await testStore();
  try {
    const user = await store.create('adopt@example.test', 'Adopt', 'hash', 'salt');
    expect(await store.adoptWatch(user, { last: today(), count: 4, best: 6 })).toMatchObject({
      count: 4,
      best: 6,
    });
    expect(await store.adoptWatch(user, { last: today(), count: 9, best: 9 })).toMatchObject({
      count: 4,
    });
    const late = await store.create('adopt-late@example.test', 'Late', 'hash', 'salt');
    const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    // A watch last kept three days ago is still alive on two embers.
    expect(
      await store.adoptWatch(late, { last: day(-3), count: 5, best: 5, embers: 0 }),
    ).toMatchObject({
      count: 5,
      embers: 0,
    });
    const gone = await store.create('adopt-gone@example.test', 'Gone', 'hash', 'salt');
    await expect(store.adoptWatch(gone, { last: day(-4), count: 5, best: 5 })).rejects.toThrow(
      'gone out',
    );
    await expect(store.adoptWatch(gone, { last: day(3), count: 5, best: 5 })).rejects.toThrow(
      'gone out',
    );
    // Only watch fields are stored, never the request envelope.
    const raw = await store.db.get<{ keys: string[] }>(
      'SELECT array(SELECT jsonb_object_keys(rhythm)) AS keys FROM learners WHERE id=$1',
      user.id,
    );
    expect(raw?.keys.sort()).toEqual([
      'best',
      'count',
      'embers',
      'last',
      'offset',
      'remind',
      'review',
    ]);
  } finally {
    await store.onModuleDestroy();
  }
});

it('reminds once in the evening, rotates copy, skips kept watches and honours one-click stop', async () => {
  const store = await testStore();
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const user = await store.create('remind@example.test', 'Nell <b>', 'hash', 'salt');
    const evening = Date.parse('2026-12-30T19:00:00Z');
    const set = (rhythm: object) =>
      store.db.run('UPDATE learners SET rhythm=$2 WHERE id=$1', user.id, JSON.stringify(rhythm));
    await set({ last: '2026-12-29', count: 5, best: 5, embers: 2 });
    // Not opted in: nothing is queued.
    expect(await store.queueReminders(evening)).toBe(0);
    const on = await store.remind(user, true, 0);
    expect(on.stop).toMatch(/^[a-f0-9]{32}$/);
    await set({ ...on, last: '2026-12-29', count: 5, best: 5, embers: 2 });
    expect(await store.queueReminders(Date.parse('2026-12-30T12:00:00Z'))).toBe(0);
    await mailer.deliverReminder(evening);
    await mailer.deliverReminder(evening + 1000);
    expect(send).toHaveBeenCalledTimes(1);
    const mail = JSON.parse(send.mock.calls[0][1]!.body as string) as {
      to: string;
      subject: string;
      html: string;
      text: string;
      headers: Record<string, string>;
    };
    expect(mail.to).toBe('remind@example.test');
    expect(mail.html).toContain('Nell &lt;b&gt;');
    expect(mail.html).toContain('Stop these emails');
    expect(mail.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    const link = new URL(mail.headers['List-Unsubscribe'].slice(1, -1));
    // Next evening: a different template.
    await mailer.deliverReminder(evening + 86400000 + 400000);
    expect(send).toHaveBeenCalledTimes(2);
    const second = JSON.parse(send.mock.calls[1][1]!.body as string) as { subject: string };
    expect(second.subject).not.toBe(mail.subject);
    // Kept today: no reminder.
    await set({ ...on, last: '2027-01-01', count: 7, best: 7, embers: 2 });
    await mailer.deliverReminder(evening + 2 * 86400000 + 800000);
    expect(send).toHaveBeenCalledTimes(2);
    // A wrong token changes nothing; the right one stops reminders.
    await store.stopReminders(user.id, 'f'.repeat(32));
    expect((await store.rhythm(user.id)).remind).toBe(true);
    await store.stopReminders(link.searchParams.get('learner')!, link.searchParams.get('token')!);
    expect((await store.rhythm(user.id)).remind).toBe(false);
    await set({ ...(await store.rhythm(user.id)), last: '2027-01-02', count: 8 });
    expect(await store.queueReminders(evening + 4 * 86400000)).toBe(0);
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});

it('sends many due reminders in one tick and lets only one server queue them', async () => {
  const store = await testStore();
  const mailer = new CompletionMailer(store);
  const old = { RESEND_API_KEY: env.RESEND_API_KEY, RECOVERY_FROM: env.RECOVERY_FROM };
  Object.assign(env, { RESEND_API_KEY: 'test', RECOVERY_FROM: 'guild@example.test' });
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  vi.stubGlobal('fetch', send);
  try {
    const evening = Date.now() - (new Date().getUTCHours() - 19) * 3600000;
    const yesterday = new Date(evening - 86400000).toISOString().slice(0, 10);
    for (let i = 0; i < 5; i++) {
      const user = await store.create(`batch-${i}@example.test`, 'Batch', 'hash', 'salt');
      const on = await store.remind(user, true, 0);
      await store.db.run(
        'UPDATE learners SET rhythm=$2 WHERE id=$1',
        user.id,
        JSON.stringify({ ...on, last: yesterday, count: 2, best: 2, embers: 2 }),
      );
    }
    const [a, b] = await Promise.all([
      store.queueReminders(evening),
      store.queueReminders(evening),
    ]);
    expect(a + b).toBe(5);
    await mailer.deliverNext();
    expect(send).toHaveBeenCalledTimes(5);
    expect(await store.queueReminders(evening)).toBe(0);
  } finally {
    Object.assign(env, old);
    vi.unstubAllGlobals();
    await store.onModuleDestroy();
  }
});

it('totals the guild week and sets a goal from last week', async () => {
  const store = await testStore();
  try {
    const user = await store.create('guild-week@example.test', 'Guild', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0]);
    const week = await store.guildWeek(user.id);
    expect(week).toMatchObject({ stars: 1, goal: 50, mine: 1 });
    expect((await store.guildWeek()).mine).toBeUndefined();
  } finally {
    await store.onModuleDestroy();
  }
});
