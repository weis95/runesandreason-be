import { joins, measure, ranges, type Craft } from './craft.js';
// The same rules drive the live preview and the independent server replay.
export type Inquiry =
  | Craft
  | { mode: 'flush'; reader: number }
  | { mode: 'seating'; pairs: [string, string][]; biased: number }
  | { mode: 'silence'; mix: number[]; tracks: number[][] }
  | { mode: 'canal'; locks: [string, string][] }
  | { mode: 'patrol'; villages: number[]; names: string[] }
  | { mode: 'blind'; roll: string[]; seen: string[] }
  | { mode: 'parallax' }
  | { mode: 'passage'; bells: number[] }
  | { mode: 'lineage'; sources: string[]; stories: string[]; parents: number[] }
  | { mode: 'overlay'; old: number[]; survey: number[] }
  | { mode: 'appeal'; before: number[]; current: number[]; gain: number[]; staff: number };

function cacheState(p: Extract<Inquiry, { mode: 'flush' }>, moves: number[]) {
  const versions = [3, 3, 3, 3];
  for (const move of moves) {
    if (move < 2) versions[move] = 4;
    else if (move < 4) versions[move] = 0;
    else if (!versions[move - 2]) versions[move - 2] = versions[p.reader];
  }
  return versions;
}
function hearingAt(p: Extract<Inquiry, { mode: 'seating' }>, v: number) {
  const index = Math.floor(v / 2);
  const pair = p.pairs[index];
  const first = pair[v % 2];
  return { first, last: pair[1 - (v % 2)], winner: index === p.biased ? first : pair[0] };
}
export function rangeFor(p: Inquiry) {
  switch (p.mode) {
    default:
      return ranges[p.mode];
    case 'flush':
      return [5, 5, 5];
    case 'seating':
      return [5, 5, 5, 5];
    case 'silence':
      return [3, 3, 3];
    case 'canal':
      return p.locks.map(() => p.locks.length - 1);
    case 'patrol':
      return [3, 3, 3, 3];
    case 'blind':
      return [5, 5, 5];
    case 'parallax':
      return [1, 1, 1, 1, 1, 1];
    case 'passage':
      return [4, 4, 5, 5];
    case 'lineage':
      return p.stories.map(() => p.sources.length - 1);
    case 'overlay':
      return [3, 3, 3, 3];
    case 'appeal':
      return p.gain.map(() => p.staff);
  }
}
function blanket(camps: number[], cell: number) {
  return camps.some(
    (t) => Math.abs((t % 4) - (cell % 4)) + Math.abs(Math.floor(t / 4) - Math.floor(cell / 4)) <= 1,
  );
}
function register(cell: number, m: number[]) {
  let x = cell % 4,
    y = Math.floor(cell / 4);
  for (let i = 0; i < m[0]; i++) [x, y] = [3 - y, x];
  return ((x + m[1]) % 4) + 4 * ((y + m[2]) % 4);
}
function residue(p: Extract<Inquiry, { mode: 'silence' }>, m: number[]) {
  return p.mix.map((n, i) => p.tracks.reduce((left, row, j) => left - m[j] * row[i], n));
}
function appeal(p: Extract<Inquiry, { mode: 'appeal' }>, m: number[]) {
  return p.current.map((n, i) => Math.min(100, n + p.gain[i] * m[i]));
}
export function readInquiry(p: Inquiry, m: number[]): string {
  switch (p.mode) {
    default:
      return measure(p, m);
    case 'flush': {
      const [, , mill, school] = cacheState(p, m);
      return 'Mill ' + (mill || 'empty') + ' · School ' + (school || 'empty');
    }
    case 'seating': {
      const [a, b, c, d] = m.map((v) => hearingAt(p, v));
      if (a.first !== b.last || a.last !== b.first || c.first !== d.last || c.last !== d.first)
        return 'Swap the same two speakers';
      if (a.winner === b.winner || c.winner !== d.winner) return 'Check the changing verdict';
      return 'Order effect · ' + c.winner + ' stable';
    }
    case 'silence': {
      const left = residue(p, m);
      const spill = left.filter((_, i) => i !== 2 && i !== 5).reduce((s, n) => s + Math.abs(n), 0);
      return spill ? 'Echo strength ' + spill : 'Two clean calls';
    }
    case 'canal': {
      if (new Set(m).size !== m.length) return '';
      const count = m.filter((id, i) =>
        i === 0 ? p.locks[id][0] === 'Boat' : p.locks[m[i - 1]][1] === p.locks[id][0],
      ).length;
      return count === m.length
        ? 'Boat → ' + p.locks[m[m.length - 1]][1]
        : count + ' locks aligned';
    }
    case 'patrol': {
      const camps = [m[0] + 4 * m[1], m[2] + 4 * m[3]];
      if (camps[0] === camps[1] || camps.some((c) => p.villages.includes(c))) return '';
      return (
        p.villages.filter((v) => blanket(camps, v)).length +
        ' of ' +
        p.villages.length +
        ' groups heard'
      );
    }
    case 'blind': {
      // Endpoints are inclusive. Everything outside the two windows stays sealed.
      const [a, b, c] = m;
      if (a >= b || c <= b || c >= p.roll.length) return '';
      const train = p.roll.slice(0, a + 1),
        trial = p.roll.slice(b, c + 1);
      if (new Set(train).size < 2 || trial.length < 2) return 'Too few voices';
      if (
        new Set(trial).size < trial.length ||
        trial.some((s) => train.includes(s) || p.seen.includes(s))
      )
        return 'A familiar voice';
      return 'Independent trial';
    }
    case 'parallax': {
      if (m[0] !== m[3] || m[2] !== m[5]) return 'Uncontrolled change';
      if (m[1] === m[4]) return 'Identical flags';
      return (m[0] ? 'East' : 'West') + ' · ' + (m[2] ? 'Safety' : 'Bank') + ' · flag isolated';
    }
    case 'passage': {
      const [dock, quay, start, end] = m;
      if (start >= end) return '';
      if (p.bells[0] + dock - 2 !== 6 || p.bells[1] + quay - 2 !== 6) return 'Clocks disagree';
      if (p.bells[2] + dock - 2 !== start + 6 || p.bells[3] + quay - 2 !== end + 6)
        return 'Trip outside marks';
      return 'Departure ' + (6 + start) + ' · arrival ' + (6 + end);
    }
    case 'lineage': {
      const n = m.filter((k, i) => k === p.parents[i]).length;
      return n + ' of ' + m.length + ' voices traced';
    }
    case 'overlay': {
      const points = p.old.map((i) => register(i, m));
      if (!points.every((v, i) => v === p.survey[i])) return 'Landmarks drift';
      return 'Greywake · Charter ' + (m[3] + 1);
    }
    case 'appeal': {
      if (m.reduce((s, n) => s + n, 0) > p.staff) return 'Overstaffed';
      const after = appeal(p, m);
      const gap = Math.max(0, ...after.map((n, i) => p.before[i] - n));
      return gap ? gap + ' points below baseline' : 'No district lost ground';
    }
  }
}
export function describeInquiry(p: Inquiry, m: number[]) {
  const result = readInquiry(p, m);
  switch (p.mode) {
    case 'keyway':
      return 'Cuts from left to right · ' + m.join(', ') + ' → Final heights · ' + result;
    case 'hold':
      return (
        'Starting columns · ' + m.map((n) => n + 1).join(', ') + ' → Final heights · ' + result
      );
    case 'pools':
      return (
        m.map((i) => joins[i].map((n) => 'ABCD'[n]).join(' + ')).join(' → ') +
        ' → Final levels · ' +
        result
      );
    case 'flush':
      return (
        m
          .map(
            (i) =>
              ['Update A', 'Update B', 'Clear mill', 'Clear school', 'Read mill', 'Read school'][i],
          )
          .join(' → ') +
        ' · ' +
        result
      );
    case 'seating':
      return m.map((i) => hearingAt(p, i).winner).join(' → ') + ' · ' + result;
    case 'patrol':
      return (
        'Camps ' + [0, 2].map((i) => 'ABCD'[m[i + 1]] + (m[i] + 1)).join(' and ') + ' · ' + result
      );
    case 'canal':
      return ['Boat', ...m.map((i) => p.locks[i][1])].join(' → ');
    case 'blind':
      return (
        p.roll.slice(0, m[0] + 1).join(' + ') +
        ' trained · ' +
        p.roll.slice(m[1], m[2] + 1).join(' + ') +
        ' tested'
      );
    case 'lineage':
      return p.sources
        .map((s, i) => s + ' ← ' + p.stories.filter((_, j) => m[j] === i).join(', '))
        .join(' · ');
    case 'appeal':
      return 'After review · ' + appeal(p, m).join('% / ') + '%';
    case 'silence':
      return 'Echoes removed · ' + m.join(' / ') + ' · ' + result;
    default:
      return result;
  }
}
