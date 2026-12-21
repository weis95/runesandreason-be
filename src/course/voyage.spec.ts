import { expect, it } from 'vitest';
import { ring } from './chimes.js';
import { simulateWatch, watches, type NightWatch } from './night-watch.js';
import { rescueWork } from './rescue-work.js';
import { updateVoyage, voyageView, type Decision } from './voyage.js';
const readings = ['listenMill', 'listenHill', 'listenReed'];
function watchProof(plan: NightWatch) {
  let at = 2;
  return plan.weather.map((weather, i) => {
    if (plan.kind === 'hearth') {
      const logs = Math.floor((3 + weather - at) / 2);
      at += 2 * logs - weather;
      return logs;
    }
    const next = i === 1 ? 2 : plan.openings[i][0];
    const move = 2 + next - at - weather;
    at = next;
    return move;
  });
}
function order(s: Parameters<typeof updateVoyage>[0], key: string) {
  const t = s.turns ?? [];
  if (key === 'night') {
    const plan = voyageView(s, rows).finale!.river!.night!;
    return updateVoyage(s, ids, { type: 'rescue', key, proof: watchProof(plan) });
  }
  const pilot = t.some((k) => ['skiff', 'lift', 'tether'].includes(k));
  return updateVoyage(s, ids, {
    type: 'rescue',
    key,
    proof: key === 'count' ? [pilot ? 0 : 3, t.includes('east') ? 4 : 1] : undefined,
  });
}
const west = [...readings, 'west'];
const ids = Array.from({ length: 104 }, (_, i) => i);
const rows = ids.map((quest) => ({ quest }));
const state = voyageView({}, rows);
const policies: Decision[] = state.decisions.filter((d) => d.boss !== undefined);
it('offers a choice for each boss and recovers a legacy completion without inventing reports', () => {
  expect(policies.map((p) => p.boss)).toEqual([28, 43, 58, 73, 88, 103]);
  expect(state.records).toEqual({});
  expect(state.links).toHaveLength(6);
  expect(state.finale?.used).toBe(0);
  for (const id of ids) {
    const before = voyageView(
      {},
      rows.filter((r) => r.quest !== id),
    );
    expect(before.finale).toBeUndefined();
    expect(before.links.every((link) => link.a !== id && link.b !== id)).toBe(true);
  }
});
it('supports both routes across every combination of guild policies and a reversible disaster', () => {
  for (let build = 0; build < 64; build++) {
    const choices = {
      tide0: 0,
      ...Object.fromEntries(policies.map((p, i) => [p.key, (build >> i) & 1])),
    };
    const survey =
      voyageView({ choices }, rows).finale!.forecast.beats[0] === 0 ? 'survey' : 'scout';
    for (const steps of [
      [survey, 'mill', 'lift', 'signal', 'grey', 'night', 'count'],
      [survey, 'signal', 'grey', 'carry', 'mill', 'night', 'count'],
    ]) {
      const result = [
        ...readings,
        ((build >> 1) & 1) !== ((build >> 2) & 1) ? 'east' : 'west',
        ...steps,
      ].reduce<Parameters<typeof updateVoyage>[0]>(order, { choices });
      const saved = voyageView(result, rows);
      expect(saved.finale?.ending).toBe(
        steps[1] === 'mill' ? 'The last shift' : 'The light on shore',
      );
    }
  }
  const lost = updateVoyage(run({}, west), ids, { type: 'rescue', key: 'reed' });
  expect(voyageView(lost, rows).finale?.lost).toBe(true);
  const rewind = updateVoyage(lost, ids, { type: 'rescue', key: 'rewind' });
  expect(voyageView(rewind, rows).finale?.lost).toBe(false);
});
it('opens reports by total progress regardless of which guild came first', () => {
  for (const count of [0, 16, 32, 48, 64, 80]) {
    const ordered = rows.slice(8).reverse().slice(0, count);
    expect(
      voyageView({}, ordered)
        .decisions.filter((d) => !d.boss)
        .at(-1)?.threshold,
    ).toBe(count);
  }
});
it('offers a scout before departure even with no configured plans and preserves the ending', () => {
  const rescue = (keys: string[]) =>
    [...west, ...keys].reduce<Parameters<typeof updateVoyage>[0]>(order, {});
  expect(voyageView(rescue(['mill']), rows).finale?.actions.map((a) => a.key)).not.toContain(
    'scout',
  );
  const home = rescue(['scout', 'signal', 'grey', 'carry', 'mill', 'night', 'count']);
  expect(home.ending).toBe('The light on shore');
  const replay = updateVoyage(home, ids, { type: 'choose', key: 'guild28', value: 1 });
  expect(replay.turns).toEqual([]);
  expect(replay.ending).toBe(home.ending);
  expect(
    voyageView(replay, rows)
      .decisions.find((d) => d.key === 'guild28')
      ?.forecasts?.map((f) => f.beats.slice(0, 2)),
  ).toEqual([
    [1, 3],
    [3, 1],
  ]);
});
it('judges and remembers all six crossover cases and applies their support to the tide', () => {
  const routes = [
    [14031, 0, 1, 2],
    [36044, 1, 0, 1, 0, 1, 0],
    [55072, 1, 3],
    [71087, 0, 0, 1],
    [82093, 1, 0, 1, 0, 1],
    [15095, 0, 1, 1, 0, 0],
  ];
  const saved = routes.reduce<Parameters<typeof updateVoyage>[0]>((s, [key, ...moves]) => {
    expect(() => updateVoyage(s, ids, { type: 'bridge', key, moves: [] })).toThrow();
    return updateVoyage(s, ids, { type: 'bridge', key, moves });
  }, {});
  const view = voyageView(saved, rows);
  expect(view.links.every((l) => l.cleared)).toBe(true);
  expect(view.finale?.forecast).toMatchObject({ budget: 10, beats: [2, 2, 2, 2, 2] });
  expect(view.finale?.watch).toContain('blocks');
});

const run = (start: Parameters<typeof updateVoyage>[0], keys: string[]) =>
  keys.reduce(order, start);
const home = [...west, 'scout', 'signal', 'grey', 'carry', 'mill', 'night', 'count'];
it('keeps losses and logs consistent even when a bridge is earned afterward', () => {
  const loss = run({}, [...west, 'survey', ...home.slice(5)]);
  const before = voyageView(loss, rows).finale!;
  expect(before.lost).toBe(true);
  expect(before.log.join()).not.toContain('steps onto');
  const bonus = updateVoyage(loss, ids, { type: 'bridge', key: 71087, moves: [0, 0, 1] });
  expect(voyageView(bonus, rows).finale).toMatchObject({
    lost: true,
    used: before.used,
    budget: before.budget,
    pendingSupport: true,
  });
  expect(bonus.ending).toBeUndefined();
  expect(run(bonus, ['reset', ...home]).ending).toBe('The light on shore');
});
it('keeps every policy distinct with all cases cleared and makes overcommitment costly', () => {
  const bridges = state.links.map((l) => l.key);
  for (let build = 0; build < 64; build++) {
    const choices = {
      tide0: build % 3,
      ...Object.fromEntries(policies.map((p, i) => [p.key, (build >> i) & 1])),
    };
    const v = voyageView({ choices, bridges }, rows);
    for (const d of v.decisions.filter((x) => x.boss))
      expect(d.forecasts![0]).not.toEqual(d.forecasts![1]);
    expect(
      run({ choices, bridges }, [
        ...readings,
        ((build >> 1) & 1) !== ((build >> 2) & 1) ? 'east' : 'west',
        ...home.slice(4),
      ]).ending,
    ).toBeTruthy();
  }
  for (const tide0 of [0, 1, 2]) {
    const choices = { tide0, guild88: 0, guild103: 0 };
    const over = run({ choices }, [...west, 'survey', 'search', 'signal', 'grey']);
    expect(voyageView(over, rows).finale).toMatchObject({ lost: true, boats: 2 });
    const saved = run(over, [
      'rewind',
      'rewind',
      'rewind',
      'rewind',
      'scout',
      'mill',
      'lift',
      'signal',
      'grey',
      'night',
      'count',
    ]);
    expect(saved.ending).toBe('The last shift');
  }
});
it('rewards planning the rescue around three extra calls', () => {
  const bridges = state.links.map((l) => l.key);
  const choices = { tide0: 0, tide32: 1, tide48: 0, tide80: 0, guild28: 1, guild58: 1 };
  const all = run({ bridges, choices }, [
    ...readings,
    'east',
    'scout',
    'signal',
    'beacon',
    'mill',
    'carry',
    'skiff',
    'grey',
    'ledger',
    'count',
  ]);
  expect(all.ending).toBe('Eight lights at dawn');
  expect(voyageView(all, rows).finale?.saved).toHaveLength(3);
});

it('keeps an existing crossing at its pre-upgrade prices until restarted', () => {
  const old = {
    choices: { tide0: 2, guild28: 1 },
    turns: ['survey', 'signal', 'grey', 'mill', 'count'],
    ending: 'The light on shore',
  };
  expect(voyageView(old, rows).finale).toMatchObject({ ending: old.ending, used: 8, budget: 9 });
  expect(voyageView(run(old, ['reset']), rows).finale).toMatchObject({ used: 0, budget: 10 });
});

it('keeps each ending through replays, including an old account’s first win', () => {
  const first = { ending: 'The last shift', choices: { tide0: 2 } };
  const second = run(first, home);
  const later = run(second, ['reset', ...home]);
  expect(voyageView(later, rows).endings).toEqual(['The last shift', 'The light on shore']);
});

it('requires a seal check and preserves the plotted evidence until the crossing resets', () => {
  const start = { decisions: { 38: 1, 54: 0, 103: 1 } };
  expect(() => run(start, ['survey'])).toThrow();
  expect(() => run(start, ['listenHill', 'listenReed', 'east'])).toThrow();
  const bad = run(start, west);
  expect(voyageView(bad, rows).finale?.lost).toBe(true);
  const changed = { ...bad, decisions: { 38: 0, 54: 0, 103: 0 } };
  const repaired = run(changed, ['rewind', 'east']);
  expect(voyageView(repaired, rows).finale).toMatchObject({ lost: false, river: { bank: 'east' } });
  expect(voyageView(run(changed, ['reset', ...west]), rows).finale).toMatchObject({
    lost: false,
    river: { bank: 'west' },
  });
});
it('rewards arriving at the neglected bank first and keeps the consequences in the final scenes', () => {
  const start = { choices: { tide0: 0 }, decisions: { 14: 1, 15: 1 }, bridges: [55072] };
  const mill = run(start, [...west, 'scout', 'mill']);
  const ridge = run(start, [...west, 'scout', 'signal', 'grey']);
  expect(() => run(ridge, ['tether'])).toThrow();
  expect(() => run(mill, ['grey'])).toThrow();
  const all = run(mill, ['tether', 'signal', 'grey', 'night', 'count']);
  const ending = voyageView(all, rows).finale!;
  expect(ending.river).toMatchObject({ pilot: true, school: true });
  expect(ending.river?.story.join(' ')).toContain('children cross');
});

it('requires both real receipts, rejects a copied launch, and restores the count after a rewind', () => {
  const pending = run({ choices: { tide0: 0 } }, [
    ...west,
    'scout',
    'signal',
    'grey',
    'carry',
    'mill',
    'night',
  ]);
  expect(() => updateVoyage(pending, ids, { type: 'rescue', key: 'count' })).toThrow();
  for (const proof of [
    [1, 1],
    [2, 3],
    [0, 1],
    [3, 4],
  ]) {
    const failed = updateVoyage(pending, ids, { type: 'rescue', key: 'count', proof });
    expect(voyageView(failed, rows).finale?.lost).toBe(true);
    expect(failed.ending).toBeUndefined();
    expect(run(failed, ['rewind', 'count']).ending).toBe('The light on shore');
  }
});

it('uses all six boss decisions at sea and lets the crew recover a false all-clear', () => {
  for (const side of [0, 1])
    for (const east of [false, true]) {
      const decisions = {
        28: side,
        43: side,
        58: side,
        73: side,
        88: side,
        103: side,
        38: Number(east),
        54: 0,
      };
      const start = run({ decisions, choices: { tide0: 0 } }, [
        ...readings,
        east ? 'east' : 'west',
        'scout',
      ]);
      const use = (save: typeof start, key: string, proof: number[]) =>
        updateVoyage(save, ids, { type: 'rescue', key, proof });
      const scene = voyageView(start, rows).finale!.river!.work!;
      expect(scene.field.device).toBe(side ? 'chimes' : 'relay');
      expect(scene).not.toHaveProperty('proof');
      expect(() => run(start, ['signal'])).toThrow();
      expect(() => use(start, 'repair', [1, 2, 3, 4])).toThrow();
      const repaired = use(
        { ...start, decisions: { 73: 1 - side } },
        'repair',
        side ? [2, 3, east ? 3 : 0, east ? 1 : 0] : [0, 1, east ? 2 : 4, 3],
      );
      const first = voyageView(repaired, rows)
        .finale!.river!.status.join(' ')
        .includes('mill needs');
      const check = run(repaired, [
        'signal',
        first ? 'mill' : 'grey',
        'carry',
        first ? 'grey' : 'mill',
        'night',
      ]);
      const empty = use(check, 'count', [2, 3]);
      const rescue = voyageView(empty, rows).finale!;
      expect(rescue.lost).toBe(false);
      expect(rescue.actions.map((a) => a.key)).toEqual(['divert']);
      expect(() => use(empty, 'count', [3, east ? 4 : 1])).toThrow();
      expect(() => use(empty, 'divert', [0, 0, 0])).toThrow();
      const safe = use(empty, 'divert', [side ? 0 : 3, side ? 5 : 2, east ? 4 : 1]);
      const home = run(safe, ['count']);
      expect(home.ending).toBe('The light on shore');
      expect(voyageView(home, rows).finale?.river?.story.join(' ')).toContain('small hand');
      expect(
        voyageView(run(start, ['mill']), rows).finale?.actions.some((a) => a.key === 'close'),
      ).toBe(!!side);
    }
});
it('leaves a crossing launched before relay repairs under its saved rules', () => {
  const before = { turns: [...west, 'scout'], tide: { bridges: [], flares: [], marks: { 73: 1 } } };
  expect(run(before, ['signal']).turns).toContain('signal');
});

it('computes a reachable rope throw for every combination of witness, bearing and bank', () => {
  for (const east of [false, true])
    for (const teacher of [0, 1])
      for (const family of [0, 1]) {
        const { field, proof } = rescueWork({ 58: teacher, 88: family }, east, true);
        expect(field).toEqual({ device: 'tow', slots: 3, bank: east ? 'east' : 'west' });
        expect(proof[2] + teacher - family).toBe(east ? 4 : 1);
        expect(proof.every((n) => n >= 0 && n <= 5)).toBe(true);
      }
});

it('requires the correct overnight work, locks the launched weather and preserves older tides', () => {
  const decisions = { 18: 1, 42: 0, 78: 0, 53: 0 };
  const keys = [...west, 'scout', 'signal', 'grey', 'lift', 'mill'];
  const start = run({ decisions, ash: true, choices: { tide0: 2 } }, keys);
  const view = (s: typeof start) => voyageView(s, rows).finale!;
  const plan = view(start).river!.night!;
  expect(plan.kind).toBe('hearth');
  expect(view(start).river!.receipts).toBeUndefined();
  expect(() => updateVoyage(start, ids, { type: 'rescue', key: 'count', proof: [0, 1] })).toThrow();
  expect(() =>
    updateVoyage(start, ids, { type: 'rescue', key: 'night', proof: [0, 0, 0, 0] }),
  ).toThrow();
  const changed = { ...start, ash: false, decisions: { 18: 0, 42: 1, 78: 1, 53: 1 } };
  expect(view(changed).river?.night).toEqual(plan);
  expect(view(changed).pendingSupport).toBe(true);
  const replay = run(changed, ['reset', ...keys]);
  const revised = view(replay).river!.night!;
  expect(revised.cost).toBe(plan.cost + 1);
  expect(simulateWatch(revised, watchProof(plan)).success).toBe(false);
  expect(view(run(start, ['night', 'rewind'])).river?.night).toEqual(plan);
  expect(
    view({ ...start, tide: { ...start.tide!, night: undefined } }).river?.receipts,
  ).toBeDefined();
});
it('every wind and furnace combination has a solution within the available supplies', () => {
  for (let policy = 0; policy < 512; policy++) {
    const marks = Object.fromEntries(
      [10, 42, 56, 58, 78, 88, 99].map((id, i) => [id, (policy >> i) & 1]),
    );
    for (const plan of Object.values(
      watches(marks, !!(policy & 128), !!(policy & 256), 6, false, false, false),
    )) {
      const proof = watchProof(plan);
      expect(simulateWatch(plan, proof).success).toBe(true);
      expect(simulateWatch(plan, proof.slice(1)).success).toBe(false);
      expect(simulateWatch(plan, [5, 5, 5, 5]).success).toBe(false);
    }
  }
});
it('charges the crew for skipping the bank in need and permits a rewind to save it', () => {
  const start = run({ choices: { tide0: 2 }, decisions: { 14: 1, 15: 1, 18: 0, 16: 1 } }, [
    ...west,
    'scout',
    'signal',
  ]);
  const late = run(start, ['grey', 'lift', 'mill']);
  const prompt = run(start, ['mill', 'lift', 'grey']);
  const view = (s: typeof start) => voyageView(s, rows).finale!;
  expect(view(late).river!.night!.cost).toBe(view(prompt).river!.night!.cost + 1);
  expect(view(run(late, ['night', 'count'])).lost).toBe(true);
  expect(
    run(late, ['rewind', 'rewind', 'rewind', 'mill', 'lift', 'grey', 'night', 'count']).ending,
  ).toBe('The last shift');
});

it('carries the receipt, watch, warning and landing through the mill echo', () => {
  const solutions = new Set<string>();
  for (const high of [0, 1])
    for (const flash of [0, 1])
      for (const receipt of [0, 1])
        for (const east of [false, true]) {
          const scene = rescueWork({ 28: high, 43: flash, 73: 1, 96: receipt }, east, false);
          const field = scene.field;
          if (field.device !== 'chimes') throw Error('Missing bell');
          expect(field.echo).toBe(1 + receipt);
          expect(field.call).toEqual([high ? 3 : 1, flash ? 1 : 2, east ? 2 : 3, 0]);
          expect(ring(field.echo, scene.proof)).toEqual(field.call);
          solutions.add(scene.proof.join());
        }
  expect(solutions.size).toBe(16);
});
