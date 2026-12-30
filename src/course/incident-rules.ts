import { hearing, schedule, type Incident, type Instrument } from './incident.js';

export interface Challenge {
  board: Incident;
  second?: number[];
  district?: (moves: number[]) => number;
  effects?: [string, string];
  alternative?: Incident;
  sample: number[];
  accepts: (moves: number[]) => boolean;
}
type Pair = [number, number];
const unique = (m: number[]) => new Set(m).size === m.length;
const same = (a: number[], b: number[]) => a.length === b.length && a.every((k, i) => k === b[i]);
function level(
  title: string,
  task: string,
  hint: string,
  effect: string,
  spec: Instrument,
  sample: number[],
  accepts = (m: number[]) => same(m, sample),
): Challenge {
  return { board: { ...spec, title, task, hint, effect }, sample, accepts };
}

export function sort(
  title: string,
  task: string,
  bins: string[],
  rows: [string, number][],
  hint: string,
  effect: string,
) {
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'sort', bins, items: rows.map((r) => r[0]) },
    rows.map((r) => r[1]),
  );
}
export function chain(
  title: string,
  task: string,
  items: string[],
  answer: number[],
  hint: string,
  effect: string,
) {
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'sequence', items, slots: answer.length },
    answer,
  );
}
export function cut(
  title: string,
  task: string,
  items: string[],
  answer: number[],
  hint: string,
  effect: string,
) {
  const target = answer.map((i) => items[i]).join('');
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'carve', items, target, slots: answer.length },
    answer,
    (m) =>
      m.length === answer.length &&
      unique(m) &&
      m.every((i) => items[i] !== undefined) &&
      m.map((i) => items[i]).join('') === target,
  );
}
export function file(
  title: string,
  task: string,
  docs: [string, string][],
  answer: number[],
  hint: string,
  effect: string,
) {
  return level(
    title,
    task,
    hint,
    effect,
    {
      kind: 'evidence',
      items: docs.map((d) => d[0]),
      notes: docs.map((d) => d[1]),
      slots: answer.length,
    },
    answer,
    (m) => same([...m].sort(), [...answer].sort()),
  );
}
export function mask(
  title: string,
  task: string,
  items: string[],
  answer: number[],
  hint: string,
  effect: string,
) {
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'mask', items, slots: answer.length },
    answer,
    (m) => same([...m].sort(), [...answer].sort()),
  );
}
export function ward(
  title: string,
  task: string,
  items: string[],
  cases: [string, number[], boolean][],
  hint: string,
  effect: string,
) {
  const accepts = (m: number[]) =>
    m.length === 2 &&
    unique(m) &&
    cases.every(([, tests, permit]) => m.every((i) => tests.includes(i)) === permit);
  const sample = items.flatMap((_, i) => items.map((_, j) => [i, j])).find(accepts);
  if (!sample) throw new Error(title);
  return level(title, task, hint, effect, { kind: 'ward', items, cases }, sample, accepts);
}
// The recorded runs are illustrative measurements on one fixed, fictional test set.
export function lab(
  title: string,
  task: string,
  axes: [string, string],
  settings: [string[], string[]],
  metrics: [string, string],
  limits: Pair,
  readings: Pair[],
  hint: string,
  effect: string,
  minimize: [boolean, boolean] = [false, true],
) {
  const accepts = (m: number[]) =>
    m.length === 2 &&
    m.every((x, i) => settings[i][x] !== undefined) &&
    readings[m[0] * settings[1].length + m[1]].every((x, i) =>
      minimize[i] ? x <= limits[i] : x >= limits[i],
    );
  const sample = settings[0].flatMap((_, i) => settings[1].map((_, j) => [i, j])).find(accepts);
  if (!sample || readings.length !== settings[0].length * settings[1].length)
    throw new Error(title);
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'experiment', axes, settings, metrics, limits, readings, minimize },
    sample,
    accepts,
  );
}
export function compare(
  title: string,
  task: string,
  units: [string, string],
  runs: [string, number, number][],
  limit: number,
  hint: string,
  effect: string,
  maximize = true,
) {
  const viable = runs.flatMap(([, n, cost]) => (cost <= limit ? [n] : []));
  const best = (maximize ? Math.max : Math.min)(...viable);
  const winner = runs.findIndex(([, n, cost]) => n === best && cost <= limit);
  if (winner < 0) throw new Error(title);
  const accepts = (m: number[]) =>
    m.length === 2 &&
    unique(m) &&
    !!runs[m[0]] &&
    runs[m[1]]?.[1] === best &&
    runs[m[1]][2] <= limit;
  return level(
    title,
    task,
    hint,
    effect,
    {
      kind: 'compare',
      items: runs.map((r) => r[0]),
      units,
      limit,
      maximize,
      readings: runs.map(([, a, b]) => [a, b]),
    },
    [winner === 0 ? 1 : 0, winner],
    accepts,
  );
}
/** Both routes compare the same readers. Keeping the clerk changes the available coal. */
export function comparePupils(
  title: string,
  task: string,
  budget: number,
  hint: string,
  effect: string,
) {
  return compare(
    title,
    task,
    ['Correct / 100', 'Coal per shift'],
    [
      ['Teacher', 97, 16],
      ['Small pupil', 90, 4],
      ['Distilled pupil', 94, 6],
      ['Large pupil', 95, 9],
    ],
    budget,
    hint,
    effect,
  );
}

export function shift(
  title: string,
  task: string,
  workers: number,
  jobs: [string, number, number][],
  hint: string,
  effect: string,
) {
  const accepts = (m: number[]) =>
    m.length === jobs.length &&
    unique(m) &&
    m.every((i) => jobs[i]) &&
    schedule(jobs, workers, m).every((j) => j.finish <= j.due);
  function find(d: number[]): number[] | undefined {
    if (accepts(d)) return d;
    for (let i = 0; i < jobs.length; i++)
      if (!d.includes(i)) {
        const result = find([...d, i]);
        if (result) return result;
      }
    return undefined;
  }
  const sample = find([]);
  if (!sample) throw new Error(title);
  return level(title, task, hint, effect, { kind: 'dispatch', workers, jobs }, sample, accepts);
}
export function court(
  title: string,
  task: string,
  penalty: number,
  cases: [string, number, boolean][],
  hint: string,
  effect: string,
) {
  const loss = [1, 2, 3, 4, 5].map((t) => hearing(cases, penalty, t).loss);
  const best = Math.min(...loss);
  const win = loss.indexOf(best) + 1;
  const accepts = (m: number[]) =>
    m.length === 2 && unique(m) && m[0] >= 1 && m[0] <= 5 && loss[m[1] - 1] === best;
  return level(
    title,
    task,
    hint,
    effect,
    { kind: 'hearing', cases, penalty },
    [win === 1 ? 2 : 1, win],
    accepts,
  );
}
