import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { AdminController } from './admin.controller.js';
import { AnalyticsController } from './analytics.controller.js';
import { CourseStore } from './course.store.js';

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

  it('groups only matching campaign visits and stages within the chosen period', async () => {
    store = await testStore();
    const admin = new AdminController(store),
      token = 'e'.repeat(64),
      cookie = 'rune_admin_session=' + token;
    await store.db.run(
      'INSERT INTO admin_sessions VALUES($1,$2,$3)',
      store.digest(token),
      Date.now() + 60000,
      Date.now() + 60000,
    );
    const campaign = new AnalyticsController(store);
    const tags = { journey: randomUUID(), campaign: 'launch', source: 'x', content: 'bell' };
    for (const stage of ['visit', 'start', 'complete', 'complete'])
      await campaign.campaign({ ...tags, stage }, 'local');
    await campaign.campaign({ ...tags, journey: randomUUID(), stage: 'start' }, 'local');
    expect((await admin.overview(cookie, '7')).visitors.campaigns).toEqual([
      { campaign: 'launch', source: 'x', content: 'bell', visits: 1, starts: 1, completions: 1 },
    ]);
    await store.db.run(
      "UPDATE campaign_events SET occurred_at=$1 WHERE stage='visit'",
      new Date(Date.now() - 12 * 86400000).toISOString(),
    );
    expect((await admin.overview(cookie, '7')).visitors.campaigns).toEqual([]);
    expect((await admin.overview(cookie, '30')).visitors.campaigns).toHaveLength(1);
  });

  it('records only opted-in page buckets and never accepts arbitrary URLs', async () => {
    store = await testStore();
    const analytics = new AnalyticsController(store);
    const event = { id: randomUUID(), visitor: randomUUID(), page: 'home' };
    expect(await analytics.view(event, 'local')).toEqual({ ok: true });
    expect(await store.db.get('SELECT page,visitor FROM visitor_events')).toEqual({
      page: 'home',
      visitor: event.visitor,
    });
    await expect(
      analytics.view({ ...event, page: '/account?email=private@example.com' }, 'local'),
    ).rejects.toThrow('Invalid analytics event');
  });

  it('counts each journey stage once without recording arbitrary campaign data', async () => {
    store = await testStore();
    const analytics = new AnalyticsController(store);
    const event = {
      journey: randomUUID(),
      campaign: 'launch',
      source: 'x',
      content: 'bell',
      stage: 'visit',
    };
    await analytics.campaign(event, 'local');
    await analytics.campaign(event, 'local');
    await analytics.campaign({ ...event, stage: 'start' }, 'local');
    expect(await store.db.all('SELECT stage FROM campaign_events')).toHaveLength(2);
    await expect(
      analytics.campaign({ ...event, content: 'name@example.com' }, 'local'),
    ).rejects.toThrow();
    await expect(
      analytics.campaign({ ...event, visitor: randomUUID() }, 'local'),
    ).rejects.toThrow();
  });

  it('stores bug report email only when the reporter supplies one', async () => {
    store = await testStore();
    const analytics = new AnalyticsController(store);
    const { id } = await analytics.riddle('local');
    const proof = (await store.db.get('SELECT answer FROM raven_riddles WHERE id=$1', id))!;
    await analytics.report(
      { message: 'A quest marker overlaps another rune.', riddle: id, answer: proof.answer },
      'local',
    );
    expect(await store.db.get('SELECT message,email FROM bug_reports')).toEqual({
      message: 'A quest marker overlaps another rune.',
      email: null,
    });
  });
});
