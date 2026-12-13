import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { AdminController } from './admin.controller.js';
import { AnalyticsController } from './analytics.controller.js';
import { CourseStore } from './course.store.js';

describe('owner console access', () => {
  let store: CourseStore | undefined;
  afterEach(() => {
    store?.onModuleDestroy();
    store = undefined;
  });

  it('refuses private metrics without a short-lived admin session', () => {
    store = new CourseStore(':memory:');
    const admin = new AdminController(store);
    expect(() => admin.overview('')).toThrow('Unlock the owner console');
  });

  it('records only opted-in page buckets and never accepts arbitrary URLs', () => {
    store = new CourseStore(':memory:');
    const analytics = new AnalyticsController(store);
    const event = { id: randomUUID(), visitor: randomUUID(), page: 'home' };
    expect(analytics.view(event, 'local')).toEqual({ ok: true });
    expect(store.db.prepare('SELECT page,visitor FROM visitor_events').get()).toEqual({
      page: 'home',
      visitor: event.visitor,
    });
    expect(() =>
      analytics.view({ ...event, page: '/account?email=private@example.com' }, 'local'),
    ).toThrow('Invalid analytics event');
  });

  it('stores bug report email only when the reporter supplies one', () => {
    store = new CourseStore(':memory:');
    const analytics = new AnalyticsController(store);
    const { id } = analytics.riddle('local');
    const proof = store.db.prepare('SELECT answer FROM raven_riddles WHERE id=?').get(id)!;
    analytics.report(
      { message: 'A quest marker overlaps another rune.', riddle: id, answer: proof.answer },
      'local',
    );
    expect(store.db.prepare('SELECT message,email FROM bug_reports').get()).toEqual({
      message: 'A quest marker overlaps another rune.',
      email: null,
    });
  });
});
