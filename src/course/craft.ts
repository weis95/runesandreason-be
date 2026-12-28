// Workshop simulation. Targets describe visible states, never the input sequence.
export type Craft =
  | { mode: 'dispatchers'; calls: number[] }
  | { mode: 'drift'; speed: number }
  | { mode: 'keyway'; pins: number[] }
  | { mode: 'shelf'; books: string[] }
  | { mode: 'banner'; flags: string[] }
  | { mode: 'quill'; stacks: string[][] }
  | { mode: 'beam'; mirrors: number[]; entry: number[] }
  | { mode: 'hold'; blocks: string[] }
  | { mode: 'trawl'; catch: string }
  | { mode: 'breakwater'; ground: string }
  | { mode: 'beads'; labels: string[] }
  | { mode: 'rubric'; rules: string[]; contestants: string[]; points: number[][] }
  | { mode: 'pools'; values: number[] }
  | { mode: 'crane'; towers: string[] }
  | { mode: 'cast'; wind: number[] }
  | { mode: 'mosaic'; stamp: string };

export const ranges: Record<Craft['mode'], number[]> = {
  dispatchers: [2, 2, 2, 2],
  drift: [4, 4, 4, 4],
  keyway: [2, 2, 2, 2, 2],
  shelf: [4, 4, 4, 4, 4],
  banner: [5, 5, 5],
  quill: [2, 2, 2, 2, 2],
  beam: [1, 1, 1, 1, 1],
  hold: [4, 4, 4, 4],
  trawl: [4, 4, 4, 4],
  breakwater: [4, 4, 4, 4],
  beads: [5, 5, 5, 5],
  rubric: [3, 3, 3],
  pools: [5, 5, 5],
  crane: [5, 5, 5, 5],
  cast: [5, 5, 5],
  mosaic: [3, 3, 3],
};
type Tool<M extends Craft['mode']> = Extract<Craft, { mode: M }>;
function glide(p: Tool<'drift'>, m: number[]) {
  let speed = p.speed,
    x = 0;
  return m.map((n) => {
    speed += n - 2;
    x += speed;
    return { x, speed };
  });
}
function teeth(p: Tool<'keyway'>, m: number[]) {
  return p.pins.map((n, i) => n - m[i] - (m[i - 1] ?? 0));
}
function cache(m: number[]) {
  const books: number[] = [];
  let hits = 0;
  for (const n of m) {
    const old = books.indexOf(n);
    if (old >= 0) {
      books.splice(old, 1);
      hits++;
    }
    books.push(n);
    if (books.length > 3) books.shift();
  }
  return { books, hits };
}
const spans = [
  [0, 2],
  [1, 2],
  [2, 2],
  [3, 2],
  [0, 3],
  [2, 3],
];
function banner(p: Tool<'banner'>, m: number[]) {
  const flags = [...p.flags];
  for (const n of m) {
    const [start, size] = spans[n];
    flags.splice(start, size, ...flags.slice(start, start + size).reverse());
  }
  return flags;
}
function quill(p: Tool<'quill'>, m: number[]) {
  const piles = p.stacks.map((s) => [...s]);
  const words = m.map((n) => piles[n].shift());
  return { piles, words };
}
// Directions clockwise from east. A slash or backslash sends each beam through a right angle.
function rays(p: Tool<'beam'>, m: number[]) {
  return p.entry.map((v, i) => {
    let x = i ? v : -1,
      y = i ? -1 : v,
      dir = i;
    const line = [[x, y]];
    for (let n = 0; n < 65; n++) {
      x += [1, 0, -1, 0][dir];
      y += [0, 1, 0, -1][dir];
      line.push([x, y]);
      if (x < 0 || x > 3 || y < 0 || y > 3)
        return {
          line,
          exit: ['East', 'South', 'West', 'North'][dir] + ' ' + (1 + (dir % 2 ? x : y)),
        };
      const j = p.mirrors.indexOf(x + 4 * y);
      if (j >= 0) dir ^= m[j] ? 1 : 3;
    }
    return { line, exit: 'Loop' };
  });
}
function stow(p: Tool<'hold'>, m: number[]) {
  const stacks = Array.from({ length: 5 }, () => [] as number[]);
  for (const [i, left] of m.entries()) {
    const shape = Array.from(p.blocks[i], Number);
    if (left + shape.length > 5) return;
    const base = Math.max(...stacks.slice(left, left + shape.length).map((s) => s.length));
    if (base + Math.max(...shape) > 5) return;
    shape.forEach((v, j) => {
      const column = stacks[left + j];
      while (column.length < base) column.push(-1);
      for (let h = 0; h < v; h++) column.push(i);
    });
  }
  return stacks;
}
function net(m: number[], v: number) {
  const x = v % 5,
    y = Math.floor(v / 5);
  return (
    Number(Math.abs(x - m[0]) + Math.abs(y - m[1]) <= 1) +
    2 * Number(Math.abs(x - m[2]) + Math.abs(y - m[3]) <= 1)
  );
}
function flood(p: Tool<'breakwater'>, m: number[]) {
  const walls = [m[0] + 5 * m[1], m[2] + 5 * m[3]];
  if (walls.some((v) => p.ground[v] !== '.') || walls[0] === walls[1]) return;
  const reached = [p.ground.indexOf('~')];
  for (const at of reached) {
    for (const d of [-1, 1, -5, 5]) {
      const v = at + d;
      if (
        v < 0 ||
        v >= 25 ||
        (Math.abs(d) === 1 && Math.floor(v / 5) !== Math.floor(at / 5)) ||
        reached.includes(v) ||
        walls.includes(v) ||
        p.ground[v] === '#'
      )
        continue;
      reached.push(v);
    }
  }
  return reached;
}
function score(p: Tool<'rubric'>, m: number[]) {
  return p.points.map((row) => row.reduce((sum, w, i) => sum + w * m[i], 0));
}
export const joins = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];
function pool(p: Tool<'pools'>, m: number[]) {
  const v = [...p.values];
  for (const n of m) {
    const [a, b] = joins[n];
    if (v[a] === v[b]) return;
    v[a] = v[b] = (v[a] + v[b]) / 2;
  }
  return v;
}
const lifts = [
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 2],
  [2, 0],
  [2, 1],
];
function crane(p: Tool<'crane'>, m: number[]) {
  const posts = [...p.towers];
  for (const n of m) {
    const [a, b] = lifts[n];
    if (!posts[a] || posts[b].length >= 3) return;
    posts[b] += posts[a].slice(-1);
    posts[a] = posts[a].slice(0, -1);
  }
  return posts;
}
function flight(p: Tool<'cast'>, m: number[]) {
  let x = 0,
    y = 0;
  const arc = [[x, y]];
  for (let i = 0; i < 5; i++) {
    x += m[0] + 2 + p.wind[i];
    y += m[1] + 3 - 2 * i + (i === 2 ? m[2] - 2 : 0);
    arc.push([x, y]);
  }
  return arc;
}
function tiles(p: Tool<'mosaic'>, m: number[]) {
  const cells = Array.from(p.stamp);
  for (const n of m) {
    const a = n + Math.floor(n / 2);
    [cells[a], cells[a + 1], cells[a + 3], cells[a + 4]] = [
      cells[a + 3],
      cells[a],
      cells[a + 4],
      cells[a + 1],
    ];
  }
  return cells;
}
function torches(p: Tool<'dispatchers'>, m: number[]) {
  let queue = 0,
    coal = 0,
    available = 0;
  return p.calls.map((n, i) => {
    const spare = Math.min(m[i], available);
    queue = Math.max(0, queue + n - 1 - spare);
    coal += m[i];
    available = m[i];
    return { queue, coal, spare };
  });
}
export function measure(p: Craft, m: number[]): string {
  switch (p.mode) {
    case 'dispatchers': {
      const log = torches(p, m);
      return (
        'Peak ' +
        Math.max(...log.map((t) => t.queue)) +
        ' · waiting ' +
        log[3].queue +
        ' · coal ' +
        log[3].coal
      );
    }
    case 'drift': {
      const t = glide(p, m);
      return 'Midway ' + t[1].x + ' · finish ' + t[3].x + ' · speed ' + t[3].speed;
    }
    case 'keyway':
      return teeth(p, m).join(' ');
    case 'shelf': {
      const { books, hits } = cache(m);
      return m.every((n) => n < p.books.length) && new Set(m).size === p.books.length
        ? books.map((i) => p.books[i]).join(' → ') +
            (hits ? ' · ' + hits + ' hit' + (hits === 1 ? '' : 's') : '')
        : '';
    }
    case 'banner':
      return banner(p, m).join(' ');
    case 'quill': {
      const { words } = quill(p, m);
      return words.includes(undefined) ? '' : words.join(' ');
    }
    case 'beam':
      return rays(p, m)
        .map((r) => r.exit)
        .join(' + ');
    case 'hold': {
      const stacks = stow(p, m);
      return stacks
        ? stacks.map((s) => s.length).join(' ') +
            ' · ' +
            stacks.flat().filter((n) => n < 0).length +
            ' gaps'
        : '';
    }
    case 'trawl': {
      const groups = ['', '', '', ''];
      Array.from(p.catch).forEach((ch, i) => {
        if (ch !== '.') groups[net(m, i)] += ch;
      });
      return groups
        .slice(1)
        .map((s, i) => ['Gold', 'Blue', 'Both'][i] + ' ' + (s || '–'))
        .join(' · ');
    }
    case 'breakwater': {
      const water = flood(p, m);
      if (!water) return '';
      const remaining = Array.from(p.ground).filter(
        (ch, i) => /[A-Z]/.test(ch) && !water.includes(i),
      );
      return remaining.length ? 'Dry · ' + remaining.join(' + ') : '';
    }
    case 'beads': {
      const [a, b, c, d] = m;
      return (
        p.labels[0] +
        ' ' +
        (a + b) +
        ' · ' +
        p.labels[1] +
        ' ' +
        (c + d) +
        ' · ' +
        p.labels[2] +
        ' ' +
        (a + c) +
        ' · ' +
        p.labels[3] +
        ' ' +
        (a + d)
      );
    }
    case 'rubric':
      return score(p, m)
        .map((v, i) => p.contestants[i] + ' ' + v)
        .join(' · ');
    case 'pools':
      return pool(p, m)?.join(' · ') ?? '';
    case 'crane':
      return (
        crane(p, m)
          ?.map((s) => s || '–')
          .join(' / ') ?? ''
      );
    case 'cast': {
      const trace = flight(p, m);
      return 'Gate ' + trace[2][1] + ' · land (' + trace[5].join(', ') + ')';
    }
    case 'mosaic':
      return tiles(p, m).join('').match(/.../g)!.join(' / ');
  }
}
