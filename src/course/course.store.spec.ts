import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { testStore } from '../../test/database.js';
import { migrate } from '../database/database.js';
import { freeIds, guestMarkers, winningMoves } from './quests.js';
it('applies migrations once, preserves data and isolates test schemas', async () => {
  const a = await testStore(),
    b = await testStore();
  try {
    await a.create('saved@example.test', 'A', 'hash', 'salt');
    await Promise.all([migrate(a.db), migrate(a.db)]);
    expect((await a.byEmail('saved@example.test'))?.name).toBe('A');
    expect(await b.byEmail('saved@example.test')).toBeUndefined();
    await a.db.exec("UPDATE schema_migrations SET checksum='edited'");
    await expect(migrate(a.db)).rejects.toThrow('Modified migration');
  } finally {
    await a.onModuleDestroy();
    await b.onModuleDestroy();
  }
});
it('rolls back the boss completion if issuing the certificate fails, then allows a retry', async () => {
  const store = await testStore();
  try {
    const user = await store.create('one@example.test', 'One', 'hash', 'salt');
    user.paid = 1;
    for (const id of [3, 4, 7])
      await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,$2)', user.id, id);
    await store.db.exec(
      "CREATE FUNCTION reject_seal() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'issuance failed'; END; $$; CREATE TRIGGER fail_certificate BEFORE UPDATE OF seal ON learners FOR EACH ROW EXECUTE FUNCTION reject_seal();",
    );
    await expect(store.answer(user, 5, winningMoves[5])).rejects.toThrow('issuance failed');
    expect(await store.progress(user.id)).not.toContain(5);
    await store.db.exec('DROP TRIGGER fail_certificate ON learners');
    expect(await store.answer(user, 5, winningMoves[5])).toBe(true);
    expect((await store.byEmail('one@example.test'))?.seal).toBeTruthy();
  } finally {
    await store.db.close();
  }
});

it('keeps legacy progress without issuing an ungraded seal', async () => {
  const store = await testStore();
  try {
    const user = await store.create('legacy@example.test', 'Legacy', 'hash', 'salt');
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', user.id);
    await store.db.run('INSERT INTO progress(learner,quest) VALUES($1,5)', user.id);
    const member = (await store.byEmail('legacy@example.test'))!;
    const first = (await store.view(member)).seal;
    expect(first).toBeNull();
    expect((await store.view(member)).seal).toBe(first);
    expect((await store.view(member)).completionDates).toEqual({ 5: null });
  } finally {
    await store.db.close();
  }
});

it('persists each death once, isolates learners and quests, and permits instant retry', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-10T09:00:00.000Z');
  const store = await testStore();
  try {
    const user = await store.create('deaths@example.test', 'Deaths', 'hash', 'salt');
    const other = await store.create('other-deaths@example.test', 'Other', 'hash', 'salt');
    const event = randomUUID(),
      now = Date.now();
    expect(await store.answer(user, 0, [])).toBe(false);
    expect((await store.view(user)).deathCounts).toEqual({});
    await expect(store.death(user, 8, event)).rejects.toThrow();
    await expect(store.death(user, 1, event)).rejects.toThrow('preceding quests');
    await expect(store.death(user, 0, 'invalid')).rejects.toThrow('UUID');
    await store.death(user, 0, event);
    vi.setSystemTime(now + 10000);
    await store.death(user, 0, event.toUpperCase());
    expect(await store.view(user)).toMatchObject({
      completed: [],
      seal: null,
      deathCounts: { 0: 1 },
      respawnAt: {},
    });
    await expect(store.allowed(user, 0)).resolves.toBeUndefined();
    expect(await store.answer(user, 0, winningMoves[0])).toBe(true);
    await store.death(other, 0, event);
    expect((await store.view(other)).deathCounts).toEqual({ 0: 1 });
    vi.setSystemTime(now + 30000);
    expect((await store.view(user)).respawnAt).toEqual({});
    expect(await store.answer(user, 0, winningMoves[0])).toBe(true);
    await store.death(user, 1, randomUUID());
    expect((await store.view(user)).deathCounts).toEqual({ 0: 1, 1: 1 });
    await expect(store.allowed(user, 0)).resolves.toBeUndefined();
  } finally {
    await store.db.close();
    vi.useRealTimers();
  }
});

it('merges guest deaths idempotently without requiring progress and validates before importing', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2026-12-10T09:00:00.000Z');
  const store = await testStore();
  try {
    const user = await store.create('guest-deaths@example.test', 'Guest', 'hash', 'salt');
    const event = randomUUID();
    const deaths = {
      5: [
        { event, at: new Date(Date.now() - 10000).toISOString() },
        { event: randomUUID(), at: '2026-01-01T00:00:00Z' },
      ],
    };
    await store.merge(user, [], [], deaths);
    await store.merge(user, [], [], deaths);
    expect(await store.view(user)).toMatchObject({
      completed: [],
      seal: null,
      deathCounts: { 5: 2 },
      respawnAt: {},
    });
    await expect(store.merge(user, guestMarkers, [], { 8: deaths[5] })).rejects.toThrow(
      'valid guest death',
    );
    expect(await store.progress(user.id)).toEqual([]);
    await expect(
      store.merge(user, [], [], { 0: [{ event, at: new Date(Date.now() + 60001).toISOString() }] }),
    ).rejects.toThrow();
    await store.merge(user, [], [], { 0: [{ event, at: new Date().toISOString() }] });
    expect((await store.view(user)).deathCounts).toEqual({ 5: 2 });
    await store.merge(user, [], [], {
      7: Array.from({ length: 1000 }, () => ({
        event: randomUUID(),
        at: new Date(Date.now() + 60000).toISOString(),
      })),
    });
    expect((await store.view(user)).deathCounts).toEqual({ 5: 2, 7: 1000 });
    expect((await store.view(user)).respawnAt).toEqual({});
  } finally {
    await store.db.close();
    vi.useRealTimers();
  }
});

it('grades all three boss phases before issuing the seal', async () => {
  const store = await testStore();
  try {
    const user = await store.create('shuffle@example.test', 'Shuffle', 'hash', 'salt');
    await store.merge(user, guestMarkers.slice(0, 7));
    expect(await store.answer(user, 5, winningMoves[5].slice(0, 6))).toBe(false);
    expect(await store.answer(user, 5, [1, 2, 0, 1, 0])).toBe(false);
    expect((await store.view(user)).seal).toBeNull();
    expect(await store.answer(user, 5, winningMoves[5])).toBe(true);
    expect((await store.view(user)).seal).toBeTruthy();
    expect(await store.answer(user, 5, winningMoves[5])).toBe(true);
  } finally {
    await store.db.close();
  }
});

it('records the first correct account answer date without changing it on replay', async () => {
  const store = await testStore();
  const clock = vi.spyOn(Date.prototype, 'toISOString');
  try {
    const user = await store.create('dates@example.test', 'Dates', 'hash', 'salt');
    expect(await store.answer(user, 0, [])).toBe(false);
    expect((await store.view(user)).completionDates).toEqual({});
    clock.mockReturnValue('2026-01-01T12:00:00.000Z');
    expect(await store.answer(user, 0, winningMoves[0])).toBe(true);
    clock.mockReturnValue('2026-01-02T12:00:00.000Z');
    expect(await store.answer(user, 0, winningMoves[0])).toBe(true);
    expect(await store.view(user)).toMatchObject({
      completed: [0],
      completionDates: { 0: '2026-01-01T12:00:00.000Z' },
    });
  } finally {
    clock.mockRestore();
    await store.db.close();
  }
});

it('merges guest dates in quest order and preserves first dates including legacy unknowns', async () => {
  const store = await testStore();
  try {
    const user = await store.create('guest@example.test', 'Guest', 'hash', 'salt');
    const date = '2026-01-01T12:00:00.000Z';
    await store.merge(user, guestMarkers, [date, null]);
    const expected = Object.fromEntries(freeIds.map((id) => [id, id === 0 ? date : null]));
    expect((await store.view(user)).completionDates).toEqual(expected);
    await store.merge(
      user,
      guestMarkers,
      freeIds.map(() => '2026-01-02T12:00:00.000Z'),
    );
    expect(await store.answer(user, 1, winningMoves[1])).toBe(true);
    expect((await store.view(user)).completionDates).toEqual(expected);
    const legacy = await store.create('unknown@example.test', 'Unknown', 'hash', 'salt');
    await store.merge(legacy, guestMarkers);
    expect((await store.view(legacy)).completionDates).toEqual(
      Object.fromEntries(freeIds.map((id) => [id, null])),
    );
    const invalid = await store.create('invalid@example.test', 'Invalid', 'hash', 'salt');
    await store.merge(invalid, [-1, guestMarkers[1]], [date, date]);
    expect((await store.view(invalid)).completionDates).toEqual({});
  } finally {
    await store.db.close();
  }
});

it('retains the first payment and enqueues one welcome when requests race', async () => {
  const store = await testStore();
  try {
    const learner = await store.create('paid@example.test', 'Guest', 'h', 's');
    await Promise.all(
      [1, 2].map(async () =>
        store.db.transaction(async (tx) => {
          await tx.run('UPDATE learners SET paid=1 WHERE id=$1', learner.id);
          await store.recordPayment(learner.id, 2900, null, undefined, tx);
        }),
      ),
    );
    expect(await store.db.all('SELECT * FROM guild_welcomes')).toHaveLength(1);
    expect(await store.db.all('SELECT * FROM guild_payments')).toHaveLength(1);
    const token = await store.session(learner.id);
    expect((await store.require(token)).paid).toBe(1);
  } finally {
    await store.onModuleDestroy();
  }
});

it('archives legacy moves once and reads snapshots without grading them again', async () => {
  const store = await testStore();
  try {
    const fresh = await store.create('ledger@example.test', 'Old', 'hash', 'salt');
    await store.db.run('UPDATE learners SET paid=1 WHERE id=$1', fresh.id);
    const learner = (await store.byId(fresh.id))!;
    for (const [quest, moves] of [
      [26, [1, 0]],
      [32, [1, 3]],
      [34, [1, 0]],
    ] as const)
      await store.db.run(
        'INSERT INTO progress(learner,quest,moves) VALUES($1,$2,$3)',
        fresh.id,
        quest,
        moves,
      );
    await store.archiveLegacy();
    const records = (await store.view(learner)).voyage!.records;
    expect(records[26][0].choice).toContain('Double');
    expect(records[32][0].choice).toContain('Crew list');
    expect(records[34][0].choice).not.toContain('Draw');
    await store.db.run('UPDATE progress SET moves=NULL WHERE learner=$1', fresh.id);
    await store.archiveLegacy();
    expect((await store.view(learner)).voyage!.records).toEqual(records);
  } finally {
    await store.db.close();
  }
});

it('keeps the best mark across replays and rules out flawless runs with a flare', async () => {
  const store = await testStore();
  try {
    const user = await store.create('marks@example.test', 'Marks', 'hash', 'salt');
    const play = async (mark?: number, flare = false) => {
      expect(await store.answer(user, 0, winningMoves[0], flare, undefined, mark)).toBe(true);
      return (await store.view(user)).marks;
    };
    expect(await play()).toEqual({ 0: 1 });
    expect(await play(4, true)).toEqual({ 0: 2 });
    expect(await play(3)).toEqual({ 0: 3 });
    expect(await play(1, true)).toEqual({ 0: 3 });
    expect(await store.answer(user, 0, [], false, undefined, 4)).toBe(false);
    expect((await store.view(user)).marks).toEqual({ 0: 3 });
    // The Keeper's Vow improves the mark but cannot rekindle a second gold reward.
    const day = new Date().toISOString().slice(0, 10);
    await store.db.run(
      'UPDATE learners SET rhythm=$2 WHERE id=$1',
      user.id,
      JSON.stringify({ embers: 0 }),
    );
    expect(await store.answer(user, 0, winningMoves[0], false, undefined, 4, day)).toBe(true);
    expect((await store.view(user)).rhythm.embers).toBe(0);
    expect(await store.answer(user, 1, winningMoves[1], false, undefined, 3, day)).toBe(true);
    expect((await store.view(user)).rhythm.embers).toBe(1);
  } finally {
    await store.db.close();
  }
});

it('raises marks from a guest save without awarding quests the guest never finished', async () => {
  const store = await testStore();
  try {
    const user = await store.create('guest-marks@example.test', 'Guest', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0], false, undefined, 2);
    await store.merge(user, [guestMarkers[0], guestMarkers[1]], [], {}, [], false, {
      0: 4,
      1: 3,
      5: 4,
    });
    expect((await store.view(user)).marks).toEqual({ 0: 4, 1: 3 });
    await store.merge(user, [guestMarkers[0]]);
    expect((await store.view(user)).marks).toEqual({ 0: 4, 1: 3 });
    const flared = await store.create('flared-marks@example.test', 'Flared', 'hash', 'salt');
    await store.merge(flared, [guestMarkers[0], guestMarkers[1]], [], {}, [1], false, {
      0: 4,
      1: 4,
    });
    expect((await store.view(flared)).marks).toEqual({ 0: 4, 1: 2 });
  } finally {
    await store.db.close();
  }
});
