import { afterEach, describe, expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { AdminController } from './admin.controller.js';
import { CourseStore } from './course.store.js';
import { FeedbackController } from './feedback.controller.js';

describe('owner console access', () => {
  let store: CourseStore | undefined;
  afterEach(async () => {
    await store?.onModuleDestroy();
    store = undefined;
  });

  it('refuses private metrics without a short-lived admin session', async () => {
    store = await testStore();
    const admin = new AdminController(store);
    await expect(admin.overview('')).rejects.toThrow('Unlock the owner console');
  });

  it('keeps customer data private, paginates, and distinguishes payment times from verification', async () => {
    store = await testStore();
    const admin = new AdminController(store);
    const token = 'c'.repeat(64),
      cookie = 'rune_admin_session=' + token;
    await expect(admin.learners('', {})).rejects.toThrow('Unlock');
    await store.db.run(
      'INSERT INTO admin_sessions VALUES($1,$2,$3)',
      store.digest(token),
      Date.now() + 60000,
      Date.now() + 60000,
    );
    const member = await store.create('private@example.test', 'Secret', 'secret-hash', 'salt');
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', member.id);
    await store.db.run(
      'INSERT INTO progress VALUES($1,$2,$3)',
      member.id,
      0,
      '2026-01-03T00:00:00.000Z',
    );
    expect((await admin.overview(cookie)).billing).toMatchObject({
      customers: 1,
      verified: 0,
      grossCents: 0,
    });
    expect((await admin.overview(cookie)).users.learners[0].recordedAt).toBeNull();
    await store.recordPayment(member.id, 2900);
    expect((await admin.overview(cookie)).users.learners[0].timeSource).toBe('verified');
    await store.recordPayment(member.id, 2900, null, 1750000200);
    await store.recordPayment(member.id, 2900, 1750000000);
    await store.recordPayment(member.id, 2900, null, 1750000400);
    for (let i = 0; i < 24; i++)
      await store.create('free' + i + '@example.test', 'Guest', 'hash', 'salt');
    const data = await admin.overview(cookie);
    expect(data.billing).toMatchObject({
      customers: 1,
      verified: 1,
      grossCents: 2900,
      newPayments: 0,
    });
    expect(data.users).toMatchObject({ total: 25, paidQuests: 1, matchCount: 25 });
    expect(data.users.learners[0]).toMatchObject({
      timeSource: 'invoice',
      recordedAt: new Date(1750000000000).toISOString(),
      completedQuests: 1,
      lastQuest: 0,
    });
    expect(JSON.stringify(data)).not.toMatch(/secret-hash|example\.test|Secret/);
    expect((await admin.learners(cookie, { page: '2' })).learners).toHaveLength(5);
    expect(
      (await admin.learners(cookie, { membership: 'paid', reference: member.id.slice(0, 13) }))
        .matchCount,
    ).toBe(1);
    await expect(admin.learners(cookie, { sort: 'other' })).rejects.toThrow();
    await expect(admin.overview(cookie, '365')).rejects.toThrow();
  });

  it('stores bug report email only when the reporter supplies one', async () => {
    store = await testStore();
    const feedback = new FeedbackController(store);
    const { id } = await feedback.riddle('local');
    const proof = (await store.db.get('SELECT answer FROM raven_riddles WHERE id=$1', id))!;
    await feedback.report(
      { message: 'A quest marker overlaps another rune.', riddle: id, answer: proof.answer },
      'local',
    );
    expect(await store.db.get('SELECT message,email FROM bug_reports')).toEqual({
      message: 'A quest marker overlaps another rune.',
      email: null,
    });
  });
});
