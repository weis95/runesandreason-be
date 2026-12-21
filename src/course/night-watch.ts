export type NightWatch = {
  kind: 'hearth' | 'rigging';
  title: string;
  cause: string;
  cost: number;
  weather: number[];
  // Heat starts at two. For a line, each pair is a safe horizontal interval.
  openings: [number, number][];
  supply: number;
};

export function simulateWatch(plan: NightWatch, moves: number[]) {
  const heat = plan.kind === 'hearth';
  let at = 2,
    used = 0;
  const levels = plan.weather.map((wind, i) => {
    const move = moves[i] ?? (heat ? 0 : 2);
    used += heat ? move : Math.abs(move - 2);
    at += heat ? move * 2 - wind : move - 2 + wind;
    const [low, high] = plan.openings[i];
    return { at, ok: at >= low && at <= high };
  });
  return {
    levels,
    used,
    success:
      moves.length === 4 &&
      moves.every((m) => Number.isInteger(m) && m >= 0 && m <= (heat ? 3 : 4)) &&
      used <= plan.supply &&
      levels.every((l) => l.ok),
  };
}

// A crew can prepare supplies during the shortest possible outbound trip.
// Unnecessary detours still cost their full price.
export function watches(
  marks: Record<string, number>,
  ash: boolean,
  east: boolean,
  available: number,
  late: boolean,
  beacon: boolean,
  ledger: boolean,
) {
  const ridge = marks[18] === 1;
  const dock = marks[53] === 0;
  const reserve = Math.min(6, Math.max(0, available));
  const price = (prepared: boolean, help: boolean) =>
    Math.max(0, reserve - Number(prepared) - Number(help)) + Number(late);
  const delay = late ? ' The neglected district waited for the second boat. Add one beat.' : '';
  const cold = marks[42] === 1;
  const crew = marks[78] === 1;
  const weather = ash ? [4, 1, 2, 3] : [1, 4, 2, 3];
  if (cold) [weather[1], weather[3]] = [weather[3], weather[1]];
  if (crew) [weather[2], weather[3]] = [weather[3], weather[2]];
  const hearth: NightWatch = {
    kind: 'hearth',
    title: 'Keep the school fire alive',
    cause:
      (ash
        ? 'The Prior’s furnace burned out. The school starts with a freezing watch.'
        : 'The old furnace warms the first watch.') +
      (cold ? ' The ridge flags let Senn move the shutters.' : ' The mill kept the flag book.') +
      (crew ? ' Senn exchanged the last two watches to attend the hearing.' : '') +
      (ridge ? ' The winter census sent help uphill.' : ' The census crew is downriver.') +
      (beacon ? ' The tower shares its embers.' : '') +
      delay,
    cost: price(ridge, beacon),
    weather,
    supply: 5,
    openings: [
      [1, 4],
      [1, 4],
      [1, 4],
      [2, 4],
    ],
  };
  const start = marks[56] === 1 ? 3 : 1;
  const side = marks[10] === 1 ? 1 : 3;
  const breeze = east ? -1 : 1;
  const gust = marks[58] === 1 ? -1 : 1;
  const final = marks[88] === 1 ? 3 : 1;
  const winds = [breeze, side === 3 ? 1 : -1, gust, marks[99] === 1 ? 1 : -1];
  const openings: [number, number][] = [
    [start, start],
    side === 3 ? [2, 3] : [1, 2],
    [2, 2],
    [final, final],
  ];
  const rigging: NightWatch = {
    kind: 'rigging',
    title: 'Rig the mill lifeline',
    cause:
      (start === 3
        ? 'The ridge witnesses found the right anchor.'
        : 'The dock witnesses found the left anchor.') +
      (final === 3
        ? ' The East family holds the right hook.'
        : ' The mill family holds the left hook.') +
      (side === 1
        ? ' The annex marks the left passage.'
        : ' The district chart marks the right passage.') +
      (dock ? ' Mara’s witness has the rope ready.' : ' The dock is waiting for its witness.') +
      (ledger ? ' The book identifies the right coil.' : '') +
      delay,
    cost: price(dock, ledger),
    weather: winds,
    openings,
    supply: 7,
  };
  return { hearth, rigging };
}
