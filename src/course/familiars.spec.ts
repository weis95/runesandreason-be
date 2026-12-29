import { expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { errands } from './errands.js';
import { collectFamiliar, familiars, sendFamiliar } from './familiars.js';
import { winningMoves } from './quests.js';

it('gives every errand one sound instruction, two flawed ones and a reason for each', () => {
  expect(new Set(errands.map((e) => e.id)).size).toBe(errands.length);
  for (const e of errands) {
    expect(e.options.filter((o) => !o.flaw)).toHaveLength(1);
    expect(new Set(e.options.map((o) => o.flaw).filter(Boolean)).size).toBe(2);
    for (const o of e.options) {
      expect(o.why.length).toBeGreaterThan(30);
      expect(o.result.length).toBeGreaterThan(20);
    }
    // Free errands only depend on the free Atlas quests.
    expect(e.after).toBeLessThan(8);
  }
});

const passTime = (store: Awaited<ReturnType<typeof testStore>>, learner: string) =>
  store.db.run(
    "UPDATE familiar_errands SET ends_at=now() - interval '1 second' WHERE learner=$1",
    learner,
  );

it('hides the answer, keeps the timer on the server and rewards a sound instruction', async () => {
  const store = await testStore();
  try {
    const user = await store.create('familiar@example.test', 'Fam', 'hash', 'salt');
    expect((await familiars(store, user)).slots[0].offer).toBeUndefined();
    await store.answer(user, 0, winningMoves[0]);
    const view = await familiars(store, user);
    const offer = view.slots[0].offer!;
    expect(offer.id).toBe('flood-summary');
    expect(JSON.stringify(view)).not.toMatch(/flaw|result|why/);
    expect(view.slots[1]).toMatchObject({ awake: false, wakesAt: 1 });
    const sound = offer.options.findIndex((o) => o.startsWith('Summarize'));
    await expect(
      sendFamiliar(store, user, { slot: 1, errand: offer.id, choice: sound, hours: 3 }),
    ).rejects.toThrow('asleep');
    const sent = await sendFamiliar(store, user, {
      slot: 0,
      errand: offer.id,
      choice: sound,
      hours: 3,
    });
    expect(sent.slots[0].running).toMatchObject({ hours: 3, ready: false });
    await expect(
      sendFamiliar(store, user, { slot: 0, errand: offer.id, choice: sound, hours: 3 }),
    ).rejects.toThrow('already');
    await expect(collectFamiliar(store, user, 0)).rejects.toThrow('not returned');
    await store.db.run(
      'UPDATE learners SET rhythm=$2 WHERE id=$1',
      user.id,
      JSON.stringify({ embers: 1, count: 3, best: 3, last: '2026-12-29', review: {} }),
    );
    await passTime(store, user.id);
    const back = await collectFamiliar(store, user, 0);
    expect(back.report).toMatchObject({
      success: true,
      rewards: { ember: true, bank: 2, trust: true },
    });
    expect(back.view.trust).toBe(1);
    expect((await store.rhythm(user.id)).embers).toBe(2);
    await expect(collectFamiliar(store, user, 0)).rejects.toThrow('not returned');
  } finally {
    await store.onModuleDestroy();
  }
});

it('wakes all three familiars with enough different errands left to send them together', async () => {
  const store = await testStore();
  try {
    const user = await store.create('familiar-team@example.test', 'Fam', 'hash', 'salt');
    for (const id of [0, 1, 2, 6, 3, 4]) await store.answer(user, id, winningMoves[id]);
    for (const expected of [1, 2, 3]) {
      const view = await familiars(store, user);
      const awake = view.slots.filter((slot) => slot.awake);
      expect(awake).toHaveLength(expected);
      expect(new Set(awake.map((slot) => slot.offer!.id)).size).toBe(expected);
      for (const slot of awake) {
        const offer = slot.offer!;
        const errand = errands.find((e) => e.id === offer.id)!;
        const choice = offer.options.indexOf(errand.options.find((o) => !o.flaw)!.text);
        await sendFamiliar(store, user, { slot: slot.slot, errand: offer.id, choice, hours: 0.25 });
      }
      await passTime(store, user.id);
      for (const slot of awake) await collectFamiliar(store, user, slot.slot);
    }
    const finished = await familiars(store, user);
    expect(finished.trust).toBe(errands.length);
    expect(finished.slots.every((slot) => !slot.offer && !slot.running)).toBe(true);
  } finally {
    await store.onModuleDestroy();
  }
});

it('returns a flawed instruction as a failure with the sound version and lets the player retry', async () => {
  const store = await testStore();
  try {
    const user = await store.create('familiar-fail@example.test', 'Fam', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0]);
    const offer = (await familiars(store, user)).slots[0].offer!;
    const vague = offer.options.findIndex((o) => o.startsWith('Read the reports'));
    await sendFamiliar(store, user, { slot: 0, errand: offer.id, choice: vague, hours: 0.25 });
    await passTime(store, user.id);
    const back = await collectFamiliar(store, user, 0);
    expect(back.report).toMatchObject({
      success: false,
      flaw: 'No clear goal',
      rewards: { ember: false, points: 0, trust: false },
    });
    expect(back.report.sound).toMatch(/^Summarize/);
    const retry = back.view.slots[0].offer!;
    expect(retry).toMatchObject({ id: 'flood-summary', retry: true });
    await expect(
      sendFamiliar(store, user, { slot: 0, errand: 'ledger-check', choice: 0, hours: 3 }),
    ).rejects.toThrow('no longer on offer');
  } finally {
    await store.onModuleDestroy();
  }
});

it('pays overnight points once even when two familiars are collected at the same moment', async () => {
  const store = await testStore();
  try {
    const user = await store.create('familiar-race@example.test', 'Fam', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0]);
    await store.answer(user, 1, winningMoves[1]);
    // Two finished overnight errands in two slots, then collected in parallel.
    for (const [slot, errand] of [
      [0, 'flood-summary'],
      [1, 'witness-labels'],
    ] as const)
      await store.db.run(
        `INSERT INTO familiar_errands(learner,slot,errand,choice,shown,hours,ends_at,success)
        VALUES($1,$2,$3,0,'{0,1,2}',9,now() - interval '1 second',true)`,
        user.id,
        slot,
        errand,
      );
    const results = await Promise.all([
      collectFamiliar(store, user, 0),
      collectFamiliar(store, user, 1),
    ]);
    expect(results.map((r) => r.report.rewards.points).sort()).toEqual([0, 2]);
  } finally {
    await store.onModuleDestroy();
  }
});

it('caps leaderboard points from overnight errands at one a day', async () => {
  const store = await testStore();
  try {
    const user = await store.create('familiar-night@example.test', 'Fam', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0]);
    await store.answer(user, 1, winningMoves[1]);
    const points: number[] = [];
    for (let i = 0; i < 2; i++) {
      const offer = (await familiars(store, user)).slots[0].offer!;
      const errand = errands.find((e) => e.id === offer.id)!;
      const sound = offer.options.indexOf(errand.options.find((o) => !o.flaw)!.text);
      await sendFamiliar(store, user, { slot: 0, errand: offer.id, choice: sound, hours: 9 });
      await passTime(store, user.id);
      points.push((await collectFamiliar(store, user, 0)).report.rewards.points);
    }
    expect(points).toEqual([2, 0]);
  } finally {
    await store.onModuleDestroy();
  }
});
