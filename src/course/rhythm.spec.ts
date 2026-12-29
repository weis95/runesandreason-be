import { expect, it } from 'vitest';
import { enrol, keepWatch, liveCount, rhythmSchema, schedule } from './rhythm.js';

const fresh = rhythmSchema.parse({});

it('starts a watch with two banked embers and grows it once a day', () => {
  let { rhythm } = keepWatch(fresh, '2026-12-30');
  expect(rhythm).toMatchObject({ last: '2026-12-30', count: 1, best: 1, embers: 2 });
  expect(keepWatch(rhythm, '2026-12-30').rhythm.count).toBe(1);
  ({ rhythm } = keepWatch(rhythm, '2026-12-31'));
  ({ rhythm } = keepWatch(rhythm, '2027-01-01'));
  expect(rhythm).toMatchObject({ count: 3, best: 3, embers: 2 });
});
it('spends embers on missed days and resets with a full bank when they run out', () => {
  const kept = { ...fresh, last: '2026-12-01', count: 5, best: 5 };
  expect(keepWatch(kept, '2026-12-03')).toMatchObject({
    spent: 1,
    rhythm: { count: 6, embers: 1 },
  });
  expect(keepWatch(kept, '2026-12-04')).toMatchObject({
    spent: 2,
    rhythm: { count: 6, embers: 0 },
  });
  expect(keepWatch(kept, '2026-12-05')).toMatchObject({
    spent: 0,
    rhythm: { count: 1, embers: 2, best: 5 },
  });
});
it('rekindles a spent ember with a gold mark, up to two', () => {
  const low = { ...fresh, last: '2026-12-01', count: 2, best: 2, embers: 1 };
  expect(keepWatch(low, '2026-12-01', true)).toMatchObject({ earned: true, rhythm: { embers: 2 } });
  expect(keepWatch({ ...low, embers: 2 }, '2026-12-01', true).earned).toBe(false);
});
it('shows a live watch while embers can still cover the gap', () => {
  const r = { ...fresh, last: '2026-12-01', count: 4, embers: 1 };
  expect(liveCount(r, '2026-12-02')).toBe(4);
  expect(liveCount(r, '2026-12-03')).toBe(4);
  expect(liveCount(r, '2026-12-04')).toBe(0);
  expect(liveCount(fresh, '2026-12-04')).toBe(0);
});
it('ignores a clock that moved backwards', () => {
  const r = { ...fresh, last: '2026-12-05', count: 4, best: 4 };
  expect(keepWatch(r, '2026-12-03').rhythm).toMatchObject({ last: '2026-12-05', count: 4 });
});
it('spaces reviews out after correct recall and brings a miss back tomorrow', () => {
  let r = enrol(fresh, 3, '2026-12-01');
  expect(r.review[3]).toEqual(['2026-12-04', 3]);
  expect(enrol(r, 3, '2026-12-09')).toBe(r);
  r = schedule(r, 3, '2026-12-04', true);
  expect(r.review[3]).toEqual(['2026-12-10', 6]);
  r = schedule(r, 3, '2026-12-10', true);
  expect(r.review[3]).toEqual(['2026-12-22', 12]);
  r = schedule(r, 3, '2026-12-22', false);
  expect(r.review[3]).toEqual(['2026-12-23', 1]);
  r = schedule(r, 3, '2026-12-23', true);
  expect(r.review[3]).toEqual(['2026-12-26', 3]);
});
