import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';
import { freeIds, guestMarkers, winningMoves } from './quests.js';
it('always isolates a test store even when deployment supplies an explicit path', () => {
  const original = env.COURSE_DB;
  try {
    env.COURSE_DB = '/absent/directory/deployment.sqlite';
    const store = new CourseStore();
    expect(store.db.prepare('PRAGMA database_list').get()?.file).toBe('');
    store.db.close();
  } finally {
    env.COURSE_DB = original;
  }
});
it('rolls back the boss completion if issuing the certificate fails, then allows a retry', () => {
  const store = new CourseStore();
  try {
    const user = store.create('one@example.test', 'One', 'hash', 'salt');
    user.paid = 1;
    for (const id of [3, 4, 7])
      store.db.prepare('INSERT INTO progress(learner,quest) VALUES(?,?)').run(user.id, id);
    store.db.exec(
      "CREATE TRIGGER fail_certificate BEFORE UPDATE OF seal ON learners BEGIN SELECT RAISE(ABORT,'issuance failed'); END;",
    );
    expect(() => store.answer(user, 5, [1, 2, 0, 1, 0])).toThrow('issuance failed');
    expect(store.progress(user.id)).not.toContain(5);
    store.db.exec('DROP TRIGGER fail_certificate');
    expect(store.answer(user, 5, [1, 2, 0, 1, 0])).toBe(true);
    expect(store.byEmail('one@example.test')?.seal).toBeTruthy();
  } finally {
    store.db.close();
  }
});

it('keeps legacy progress without issuing an ungraded seal', () => {
  const store = new CourseStore(':memory:');
  try {
    const user = store.create('legacy@example.test', 'Legacy', 'hash', 'salt');
    store.db.prepare('UPDATE learners SET paid=1 WHERE id=?').run(user.id);
    store.db.prepare('INSERT INTO progress(learner,quest) VALUES(?,5)').run(user.id);
    const member = store.byEmail('legacy@example.test')!;
    const first = store.view(member).seal;
    expect(first).toBeNull();
    expect(store.view(member).seal).toBe(first);
    expect(store.view(member).completionDates).toEqual({ 5: null });
  } finally {
    store.db.close();
  }
});

it('migrates legacy progress with unknown dates and preserves dates on reopening', () => {
  const directory = mkdtempSync(join(tmpdir(), 'laerred-progress-'));
  const path = join(directory, 'course.sqlite');
  let db = new DatabaseSync(path);
  try {
    db.exec(`CREATE TABLE progress(learner TEXT,quest INTEGER,PRIMARY KEY(learner,quest));
      INSERT INTO progress(learner,quest) VALUES('legacy',0);`);
    db.close();
    const store = new CourseStore(path);
    db = store.db;
    expect(db.prepare('SELECT * FROM progress').get()).toMatchObject({
      learner: 'legacy',
      quest: 0,
      completed_at: null,
    });
    db.prepare('INSERT INTO progress(learner,quest,completed_at) VALUES(?,?,?)').run(
      'legacy',
      1,
      '2026-01-01T12:00:00.000Z',
    );
    db.prepare('INSERT INTO quest_deaths VALUES(?,?,?,?)').run('legacy', 0, 'death-event', 123);
    db.close();
    const reopened = new CourseStore(path);
    db = reopened.db;
    expect(db.prepare('SELECT quest,completed_at FROM progress ORDER BY quest').all()).toEqual([
      { quest: 0, completed_at: null },
      { quest: 1, completed_at: '2026-01-01T12:00:00.000Z' },
    ]);
    expect(db.prepare('SELECT * FROM quest_deaths').get()).toMatchObject({
      learner: 'legacy',
      quest: 0,
      event: 'death-event',
      died_at: 123,
    });
  } finally {
    if (db.isOpen) db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

it('persists each death once, isolates learners and quests, and expires the cooldown without completion', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-10T09:00:00.000Z');
  const store = new CourseStore();
  try {
    const user = store.create('deaths@example.test', 'Deaths', 'hash', 'salt');
    const other = store.create('other-deaths@example.test', 'Other', 'hash', 'salt');
    const event = randomUUID(),
      now = Date.now();
    expect(store.answer(user, 0, [])).toBe(false);
    expect(store.view(user).deathCounts).toEqual({});
    expect(() => store.death(user, 8, event)).toThrow();
    expect(() => store.death(user, 1, event)).toThrow('preceding quests');
    expect(() => store.death(user, 0, 'invalid')).toThrow('UUID');
    store.death(user, 0, event);
    vi.setSystemTime(now + 10000);
    store.death(user, 0, event.toUpperCase());
    expect(store.view(user)).toMatchObject({
      completed: [],
      seal: null,
      deathCounts: { 0: 1 },
      respawnAt: { 0: now + 30000 },
    });
    expect(() => store.allowed(user, 0)).toThrow('respawn cooldown');
    expect(() => store.answer(user, 0, winningMoves[0])).toThrow('respawn cooldown');
    store.death(other, 0, event);
    expect(store.view(other).deathCounts).toEqual({ 0: 1 });
    vi.setSystemTime(now + 30000);
    expect(store.view(user).respawnAt).toEqual({});
    expect(store.answer(user, 0, winningMoves[0])).toBe(true);
    store.death(user, 1, randomUUID());
    expect(store.view(user).deathCounts).toEqual({ 0: 1, 1: 1 });
    expect(() => store.allowed(user, 0)).not.toThrow();
  } finally {
    store.db.close();
    vi.useRealTimers();
  }
});

it('merges guest deaths idempotently without requiring progress and validates before importing', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-10T09:00:00.000Z');
  const store = new CourseStore();
  try {
    const user = store.create('guest-deaths@example.test', 'Guest', 'hash', 'salt');
    const event = randomUUID();
    const deaths = {
      5: [
        { event, at: new Date(Date.now() - 10000).toISOString() },
        { event: randomUUID(), at: '2026-01-01T00:00:00Z' },
      ],
    };
    store.merge(user, [], [], deaths);
    store.merge(user, [], [], deaths);
    expect(store.view(user)).toMatchObject({
      completed: [],
      seal: null,
      deathCounts: { 5: 2 },
      respawnAt: { 5: Date.now() + 20000 },
    });
    expect(() => store.merge(user, guestMarkers, [], { 8: deaths[5] })).toThrow(
      'valid guest death',
    );
    expect(store.progress(user.id)).toEqual([]);
    expect(() =>
      store.merge(user, [], [], { 0: [{ event, at: new Date(Date.now() + 60001).toISOString() }] }),
    ).toThrow();
    store.merge(user, [], [], { 0: [{ event, at: new Date().toISOString() }] });
    expect(store.view(user).deathCounts).toEqual({ 5: 2 });
    store.merge(user, [], [], {
      7: Array.from({ length: 1000 }, () => ({
        event: randomUUID(),
        at: new Date(Date.now() + 60000).toISOString(),
      })),
    });
    expect(store.view(user).deathCounts).toEqual({ 5: 2, 7: 1000 });
    expect(store.view(user).respawnAt[7]).toBe(Date.now() + 90000);
  } finally {
    store.db.close();
    vi.useRealTimers();
  }
});

it('grades boss submissions by original trial indices, rejecting prefixes and malformed orders', () => {
  const store = new CourseStore();
  try {
    const user = store.create('shuffle@example.test', 'Shuffle', 'hash', 'salt');
    store.merge(user, guestMarkers.slice(0, 7));
    const order = [4, 2, 3, 0, 1],
      correct = order.map((i) => winningMoves[5][i]);
    expect(store.answer(user, 5, correct.slice(0, 4), order)).toBe(false);
    expect(store.answer(user, 5, winningMoves[5], order)).toBe(false);
    expect(() => store.answer(user, 5, correct, [4, 2, 3, 0, 0])).toThrow('Boss order');
    expect(store.view(user).seal).toBeNull();
    expect(store.answer(user, 5, correct, order)).toBe(true);
    expect(store.view(user).seal).toBeTruthy();
    expect(store.answer(user, 5, winningMoves[5])).toBe(true);
  } finally {
    store.db.close();
  }
});

it('records the first correct account answer date without changing it on replay', () => {
  const store = new CourseStore();
  const clock = vi.spyOn(Date.prototype, 'toISOString');
  try {
    const user = store.create('dates@example.test', 'Dates', 'hash', 'salt');
    expect(store.answer(user, 0, [])).toBe(false);
    expect(store.view(user).completionDates).toEqual({});
    clock.mockReturnValue('2026-01-01T12:00:00.000Z');
    expect(store.answer(user, 0, winningMoves[0])).toBe(true);
    clock.mockReturnValue('2026-01-02T12:00:00.000Z');
    expect(store.answer(user, 0, winningMoves[0])).toBe(true);
    expect(store.view(user)).toMatchObject({
      completed: [0],
      completionDates: { 0: '2026-01-01T12:00:00.000Z' },
    });
  } finally {
    clock.mockRestore();
    store.db.close();
  }
});

it('merges guest dates in quest order and preserves first dates including legacy unknowns', () => {
  const store = new CourseStore();
  try {
    const user = store.create('guest@example.test', 'Guest', 'hash', 'salt');
    const date = '2026-01-01T12:00:00.000Z';
    store.merge(user, guestMarkers, [date, null]);
    const expected = Object.fromEntries(freeIds.map((id) => [id, id === 0 ? date : null]));
    expect(store.view(user).completionDates).toEqual(expected);
    store.merge(
      user,
      guestMarkers,
      freeIds.map(() => '2026-01-02T12:00:00.000Z'),
    );
    expect(store.answer(user, 1, winningMoves[1])).toBe(true);
    expect(store.view(user).completionDates).toEqual(expected);
    const legacy = store.create('unknown@example.test', 'Unknown', 'hash', 'salt');
    store.merge(legacy, guestMarkers);
    expect(store.view(legacy).completionDates).toEqual(
      Object.fromEntries(freeIds.map((id) => [id, null])),
    );
    const invalid = store.create('invalid@example.test', 'Invalid', 'hash', 'salt');
    store.merge(invalid, [-1, guestMarkers[1]], [date, date]);
    expect(store.view(invalid).completionDates).toEqual({});
  } finally {
    store.db.close();
  }
});

it('restores a SQLite backup with paid access, session, graded seal and first completion dates', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'laerred-restore-'));
  const original = new CourseStore(join(folder, 'original.sqlite'));
  try {
    const user = original.create('restore@example.test', 'Ferryman', 'hash', 'salt');
    original.db.prepare('UPDATE learners SET paid=1 WHERE id=?').run(user.id);
    original.merge(user, guestMarkers);
    expect(original.answer(user, 5, winningMoves[5])).toBe(true);
    const token = original.session(user.id),
      expected = original.view(original.byId(user.id)!);
    const destination = join(folder, 'restored.sqlite');
    await backup(original.db, destination);
    const restored = new CourseStore(destination);
    try {
      const member = restored.require(token);
      expect(restored.view(member)).toEqual(expected);
      expect(expected.seal).toBeTruthy();
      expect(() => restored.allowed(member, 8)).not.toThrow();
      expect(
        restored.db.prepare('SELECT name FROM learners WHERE seal=?').get(expected.seal),
      ).toMatchObject({ name: 'Ferryman' });
    } finally {
      restored.db.close();
    }
  } finally {
    original.db.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
