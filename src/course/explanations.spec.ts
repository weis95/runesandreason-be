import { expect, it } from 'vitest';
import { testStore } from '../../test/database.js';
import { applications } from './applications.js';
import { region } from './districts.js';
import { explanations } from './explain-content.js';
import { bossChallenge, explain, explainAsGuest, prompt } from './explanations.js';
import { winningMoves } from './quests.js';
import { isBoss } from './weak-spots.js';

const today = () => new Date().toISOString().slice(0, 10);

it('has one right reason, two contrasted wrong ones and a principle for every quest', () => {
  for (let id = 0; id <= 103; id++) {
    const e = explanations[id];
    expect(e, 'quest ' + id).toBeDefined();
    expect(
      e.choices.filter((c) => !c.contrast),
      'quest ' + id,
    ).toHaveLength(1);
    expect(new Set(e.choices.map((c) => c.text)).size).toBe(3);
    expect(e.principle.length).toBeGreaterThan(20);
  }
});

it('offers a different case for each principle without teaching the answer before a fight', () => {
  expect(new Set(Object.values(applications).map(([question]) => question)).size).toBe(104);
  for (let id = 0; id < 104; id++) {
    const [question, answer, second, third, why] = applications[id];
    expect(question.endsWith('?'), String(id)).toBe(true);
    expect(new Set([answer, second, third]).size).toBe(3);
    const words = (s: string) => s.split(' ').length;
    expect(words(answer), String(id)).toBeLessThanOrEqual(
      1.25 * Math.max(words(second), words(third)),
    );
    expect(why.length).toBeGreaterThan(30);
    if (isBoss(id)) continue;
    const boss = id < 8 ? 5 : 28 + region(id) * 15;
    for (const learner of ['Senn', 'Mara', 'Ren']) {
      const original = prompt(id, learner)!;
      const challenge = prompt(id, learner, boss)!;
      expect(challenge.question).toBe(question);
      expect(challenge.question).not.toBe(original.question);
      expect(challenge.choices.some((c) => original.choices.includes(c))).toBe(false);
      const right = explanations[id].choices.find((c) => !c.contrast)!.text;
      expect(challenge.choices.indexOf(answer)).not.toBe(original.choices.indexOf(right));
    }
  }
});

it('sends the question and choices without the answer key', () => {
  const p = prompt(6, 'learner-a')!;
  expect(p.choices).toHaveLength(3);
  expect(JSON.stringify(p)).not.toMatch(/contrast|principle|right/);
});

it('grades guests without storing or rewarding anything', () => {
  const p = prompt(0)!;
  const right = p.choices.findIndex((c) => c.startsWith('The bell followed'));
  expect(explainAsGuest(0, right)).toMatchObject({ correct: true, right, ember: false });
  expect(explainAsGuest(0, (right + 1) % 3)).toMatchObject({ correct: false, right });
  expect(explainAsGuest(0, right).reflection?.question).toContain('curfew');
  expect(explainAsGuest(0, (right + 1) % 3).reflection).toBeUndefined();
  expect(() => explainAsGuest(40, 0)).toThrow('Sign in');
});

it('rewards only a correct first answer, records misses and schedules a review', async () => {
  const store = await testStore();
  try {
    const user = await store.create('explain@example.test', 'Explain', 'hash', 'salt');
    const set = (embers: number) =>
      store.db.run(
        'UPDATE learners SET rhythm=$2 WHERE id=$1',
        user.id,
        JSON.stringify({ last: today(), count: 2, best: 2, embers, review: {} }),
      );
    await expect(explain(store, user, { quest: 0, choice: 0, day: today() })).rejects.toThrow(
      'Finish',
    );
    await store.answer(user, 0, winningMoves[0]);
    await store.answer(user, 1, winningMoves[1]);
    await set(0);
    const pos = (quest: number, start: string) =>
      prompt(quest, user.id)!.choices.findIndex((c) => c.startsWith(start));
    // Quest 0: right first time earns an ember.
    const won = await explain(store, user, {
      quest: 0,
      choice: pos(0, 'The bell followed'),
      day: today(),
    });
    expect(won).toMatchObject({ correct: true, ember: true });
    // Answering again, even correctly, earns nothing more.
    expect(
      (await explain(store, user, { quest: 0, choice: pos(0, 'The bell followed'), day: today() }))
        .ember,
    ).toBe(false);
    // Quest 1: a wrong first answer is recorded as a weak spot and comes back tomorrow.
    const wrong = await explain(store, user, {
      quest: 1,
      choice: pos(1, 'The crew can read only one'),
      day: today(),
    });
    expect(wrong).toMatchObject({ correct: false, ember: false });
    expect(wrong.contrast).toMatch(/limit was how much would fit/);
    expect(wrong.rhythm.review['1']?.[1]).toBe(1);
    expect((await store.view(user)).weak).toEqual([1]);
    // A right answer after a miss clears the weak spot but earns no ember.
    await set(0);
    const later = await explain(store, user, {
      quest: 1,
      choice: pos(1, 'Space was limited'),
      day: today(),
    });
    expect(later).toMatchObject({ correct: true, ember: false });
    expect((await store.view(user)).weak).toEqual([]);
  } finally {
    await store.onModuleDestroy();
  }
});

it('records the actual choice and awards a first answer once across tabs', async () => {
  const store = await testStore();
  try {
    const user = await store.create('double@example.test', 'Mara', 'hash', 'salt');
    await store.answer(user, 0, winningMoves[0]);
    await store.db.run(
      'UPDATE learners SET rhythm=$2 WHERE id=$1',
      user.id,
      JSON.stringify({ embers: 0 }),
    );
    const choice = prompt(0, user.id)!.choices.findIndex((c) => c.startsWith('The bell followed'));
    const results = await Promise.all(
      [0, 1].map(() => explain(store, user, { quest: 0, choice, day: today() })),
    );
    expect(results.filter((r) => r.ember)).toHaveLength(1);
    expect(results.filter((r) => r.learned)).toHaveLength(1);
    expect((await store.view(user)).rhythm.embers).toEqual(1);
    const record = await store.db.get(
      'SELECT choice,correct FROM explanations WHERE learner=$1 AND quest=0',
      user.id,
    );
    expect(record).toEqual({ choice: 0, correct: true });
  } finally {
    await store.onModuleDestroy();
  }
});

it('targets repeated mistakes first and shares the daily ember with new gold marks', async () => {
  const store = await testStore();
  try {
    const user = await store.create('review-order@example.test', 'Rune', 'hash', 'salt');
    const day = today();
    await store.db.run(
      'UPDATE learners SET rhythm=$2 WHERE id=$1',
      user.id,
      JSON.stringify({ embers: 0 }),
    );
    for (const id of [0, 1, 2, 6, 3, 4, 7])
      await store.answer(user, id, winningMoves[id], false, undefined, id === 0 ? 3 : 2, day);
    const attempt = (quest: number, correct: boolean) => {
      const text = explanations[quest].choices.find((c) => !c.contrast === correct)!.text;
      const choice = prompt(quest, user.id)!.choices.indexOf(text);
      return explain(store, user, { quest, choice, day });
    };
    expect(await attempt(1, true)).toMatchObject({
      learned: true,
      ember: false,
      rhythm: { embers: 1 },
    });
    await attempt(2, false);
    await attempt(2, false);
    await attempt(0, false);
    expect(await bossChallenge(store, user, 5)).toMatchObject({ quest: 2 });
    expect(await attempt(2, true)).toMatchObject({ learned: true, ember: false, weak: [0] });
    const challenge = (await bossChallenge(store, user, 5))!;
    expect(challenge).toMatchObject({ quest: 0 });
    const right = challenge.choices.indexOf(applications[0][1]);
    const guard = await explain(store, user, { quest: 0, boss: 5, day, choice: right });
    expect(guard).toMatchObject({
      guard: true,
      ember: false,
      right,
      principle: applications[0][4],
    });
    expect(guard.reflection).toBeUndefined();
    const recorded = () =>
      store.db.get('SELECT boss,correct FROM explanations WHERE learner=$1 AND quest=0', user.id);
    expect(await recorded()).toEqual({ boss: 5, correct: true });
    await attempt(0, false);
    expect(await recorded()).toEqual({ boss: null, correct: false });
    await store.answer(user, 5, winningMoves[5]);
    expect(await bossChallenge(store, user, 5)).toBeUndefined();
  } finally {
    await store.onModuleDestroy();
  }
});
