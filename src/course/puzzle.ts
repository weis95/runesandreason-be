import { describeInquiry, rangeFor, readInquiry, type Inquiry } from './inquiry.js';
// Shared by the game and server. Only the public physics and visible goals
// travel with a scene. The server independently replays every move.
export type Puzzle =
  | Inquiry
  | { mode: 'cross'; terrain: string[] }
  | { mode: 'pour'; tanks: number[] }
  | { mode: 'circuit'; links: string[]; start: string }
  | { mode: 'switch'; names: string[]; pairs: number[][] }
  | { mode: 'prism'; rings: string[] }
  | { mode: 'signal'; waves: string[] }
  | { mode: 'scale'; weights: number[] }
  | { mode: 'shift'; duration: number[]; jobs: string[]; closed: number }
  | { mode: 'census'; blocked: string[]; names: string[] }
  | { mode: 'logic'; sensors: string[] }
  | { mode: 'cut'; strip: string[]; lexicon: string[] }
  | { mode: 'echo'; call: number[]; notes: string[]; rules: string[] }
  | { mode: 'survey'; beacons: number[] }
  | { mode: 'veil'; stamps: string; privateInk: string }
  | { mode: 'sorter'; signs: string[]; tags: string[] }
  | { mode: 'ice'; grid: string[] };

export type Work = { device: 'work'; puzzle: Puzzle; slots: number; goals: string[] };
const movesOfWater = [
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 2],
  [2, 0],
  [2, 1],
];
const directions = ['North', 'East', 'South', 'West'];
const operators = ['AND', 'OR', 'XOR'];
export const numbers = (s: string) => Array.from(s, Number);
const same = (a: number, b: number) => Math.floor(a / 4) === Math.floor(b / 4);
function distance(a: number, b: number) {
  return Math.abs((a % 4) - (b % 4)) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4));
}
function walk(p: Extract<Puzzle, { mode: 'cross' | 'ice' }>, moves: number[]) {
  const map = (p.mode === 'ice' ? p.grid : p.terrain).join('');
  const trail = [map.indexOf('S')];
  let at = trail[0];
  for (const [i, dir] of moves.entries()) {
    const start = at;
    for (;;) {
      const next = at + [-4, 1, 4, -1][dir];
      if (
        next < 0 ||
        next >= 16 ||
        !Number.isInteger(next) ||
        (dir % 2 === 1 && !same(at, next)) ||
        map[next] === '#'
      )
        break;
      if (p.mode === 'cross' && (trail.includes(next) || map[next] === String(i % 2))) break;
      at = next;
      trail.push(at);
      if (p.mode !== 'ice' || map[next] === '+' || map[next] === 'A' || map[next] === 'B') break;
    }
    if (at === start || ('AB'.includes(map[at]) && i < moves.length - 1))
      return { trail, valid: false, at: start };
  }
  return { trail, valid: true, at };
}
function transfer(tanks: number[], moves: number[]) {
  const fill = [tanks[0], 0, 0];
  for (const n of moves) {
    const [a, b] = movesOfWater[n];
    const volume = Math.min(fill[a], tanks[b] - fill[b]);
    if (!volume) return undefined;
    fill[a] -= volume;
    fill[b] += volume;
  }
  return fill;
}
function layers(names: string[], pairs: number[][], draft: number[]) {
  const rows = [[...names]];
  pairs.forEach(([a, b], i) => {
    const row = [...rows[i]];
    if (draft[i]) [row[a], row[b]] = [row[b], row[a]];
    rows.push(row);
  });
  return rows;
}
function rotate(row: string, k: number) {
  return row.slice(k) + row.slice(0, k);
}
function waveform(waves: string[], moves: number[]) {
  return waves.map((row, i) => numbers(rotate(row, moves[i] ?? 0)));
}
function splice(strip: string[], draft: number[]) {
  const pieces = [strip[0]];
  for (let i = 1; i < strip.length; i++) {
    if (draft[i - 1]) pieces.push(strip[i]);
    else pieces[pieces.length - 1] += strip[i];
  }
  return pieces;
}
function truth(moves: number[]) {
  const op = (a: number, b: number, n: number) => (n === 0 ? a & b : n === 1 ? a | b : a ^ b);
  return Array.from({ length: 8 }, (_, i) =>
    op(op(i >> 2, (i >> 1) & 1, moves[0]), op((i >> 1) & 1, i & 1, moves[1]), moves[2]),
  );
}
function covers(m: number[]) {
  const top = 4 * (m[1] ?? 0) + (m[0] ?? 0),
    left = 4 * (m[3] ?? 0) + (m[2] ?? 0);
  return [
    [top, top + 1, top + 2],
    [left, left + 4, left + 8],
  ];
}
function maxValues(p: Puzzle, n: number): number[] {
  switch (p.mode) {
    case 'veil':
      return [1, 3, 3, 1];
    case 'prism':
      return p.rings.map((s) => s.length - 1);
    case 'pour':
    case 'signal':
    case 'shift':
      return Array<number>(n).fill(5);
    case 'logic':
    case 'scale':
    case 'census':
      return Array<number>(n).fill(2);
    case 'survey':
    case 'echo':
    case 'ice':
    case 'cross':
      return Array<number>(n).fill(3);
    case 'circuit':
    case 'switch':
    case 'cut':
    case 'sorter':
      return Array<number>(n).fill(1);
    default:
      return rangeFor(p);
  }
}
export function evaluate(p: Puzzle, m: number[]): string {
  switch (p.mode) {
    case 'cross':
    case 'ice': {
      const t = walk(p, m);
      const map = (p.mode === 'ice' ? p.grid : p.terrain).join('');
      return t.valid && t.trail.some((i) => map[i] === '*') && ['A', 'B'].includes(map[t.at])
        ? map[t.at]
        : '';
    }
    case 'pour':
      return transfer(p.tanks, m)?.join(' · ') ?? '';
    case 'switch':
      return layers(p.names, p.pairs, m).at(-1)!.join(' · ');
    case 'circuit':
      return numbers(p.start)
        .map((v, j) =>
          m.reduce((bit, on, i) => (on && p.links[i].includes(String(j)) ? 1 - bit : bit), v),
        )
        .join('');
    case 'prism': {
      const rows = p.rings.map((row, i) => rotate(row, m[i] ?? 0));
      return [0, 2].map((k) => rows.map((r) => r[k]).join('')).join(' / ');
    }
    case 'signal': {
      const rows = waveform(p.waves, m);
      return rows[0].map((_, i) => rows.reduce((v, r) => v + r[i], 0)).join('');
    }
    case 'scale': {
      const delta = m.reduce((v, t, i) => v + (t === 1 ? -1 : t === 2 ? 1 : 0) * p.weights[i], 0);
      return (
        m.filter(Boolean).length +
        ' loaded · ' +
        (delta === 0 ? 'level' : Math.abs(delta) + (delta > 0 ? ' right' : ' left'))
      );
    }
    case 'shift': {
      const occupied = new Set([p.closed]);
      for (const [i, time] of m.entries())
        for (let j = time; j < time + p.duration[i]; j++) {
          if (occupied.has(j) || j > 7) return '';
          occupied.add(j);
        }
      return (
        p.jobs[m.indexOf(Math.min(...m))] +
        ' first · end ' +
        Math.max(...m.map((t, i) => t + p.duration[i]))
      );
    }
    case 'census': {
      if (m.some((v, i) => p.blocked[i].includes(String(v)) || v === m[i - 1])) return '';
      return [0, 1, 2].map((v) => m.filter((n) => n === v).length).join(' · ');
    }
    case 'logic':
      return truth(m).join('');
    case 'cut': {
      const parts = splice(p.strip, m);
      return parts.every((t) => p.lexicon.includes(t)) ? parts.length + ' stamps' : '';
    }
    case 'echo':
      return (
        p.rules.find(
          (rule) =>
            m.length === p.call.length &&
            m.every((note, i) => {
              const source = rule.startsWith('Reverse') ? p.call.length - 1 - i : i;
              const shift = rule.endsWith('up') ? 1 : rule.endsWith('down') ? -1 : 0;
              return note === (p.call[source] + shift + p.notes.length) % p.notes.length;
            }),
        ) ?? ''
      );
    case 'survey':
      return [m[0] + 4 * m[1], m[2] + 4 * m[3]]
        .map((point) => p.beacons.map((b) => distance(b, point)).join(''))
        .join(' / ');
    case 'veil': {
      const hidden = new Set(covers(m).flat());
      if (numbers(p.privateInk).some((n, i) => n === 1 && !hidden.has(i))) return '';
      return Array.from(p.stamps)
        .filter((ch, i) => ch !== '.' && !hidden.has(i))
        .join('');
    }
    default:
      return readInquiry(p, m);
    case 'sorter':
      return p.signs.map((s) => (numbers(s).some((v, i) => v && m[i]) ? 0 : 1)).join('');
  }
}
export function outcomeFor(work: Work, m: number[]) {
  if (
    m.length !== work.slots ||
    maxValues(work.puzzle, work.slots).some(
      (max, i) => !Number.isInteger(m[i]) || m[i] < 0 || m[i] > max,
    )
  )
    return -1;
  return work.goals.indexOf(evaluate(work.puzzle, m));
}
export function recordWork(work: Work, m: number[]) {
  const p = work.puzzle;
  let summary: string;
  switch (p.mode) {
    case 'ice':
    case 'cross':
      summary = m.map((i) => directions[i]).join(' → ');
      break;
    case 'pour':
      summary = m.map((i) => movesOfWater[i].map((k) => 'ABC'[k]).join('→')).join(' · ');
      break;
    case 'cut':
      summary = splice(p.strip, m).join(' | ');
      break;
    case 'logic':
      summary = m.map((i) => operators[i]).join(' · ');
      break;
    case 'scale':
      summary = m.map((k, i) => p.weights[i] + ' ' + ['off', 'left', 'right'][k]).join(' · ');
      break;
    case 'echo':
      return m.map((i) => p.notes[i]).join(' ') + ' · ' + evaluate(p, m);
    case 'shift':
      summary = p.jobs.map((name, i) => name + ' at ' + m[i]).join(' · ');
      break;
    case 'census':
      summary = m.map((k) => p.names[k]).join(' → ');
      break;
    case 'sorter':
      summary = p.tags.filter((_, i) => m[i]).join(' + ');
      break;
    case 'circuit':
    case 'switch':
      summary = 'Active ' + m.flatMap((v, i) => (v ? [i + 1] : [])).join(', ');
      break;
    case 'survey':
    case 'veil':
      summary = '(' + m[0] + ', ' + m[1] + ') · (' + m[2] + ', ' + m[3] + ')';
      break;
    default:
      return describeInquiry(p, m);
    case 'signal':
    case 'prism':
      summary = 'Offsets ' + m.join(' · ');
  }
  return summary + ' → ' + evaluate(p, m);
}
