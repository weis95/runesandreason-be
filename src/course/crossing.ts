import type { Trail } from './consequences.js';
import { balance } from './districts.js';
export interface Save extends Trail {
  revision?: number;
  // Freeze conditions at launch. A newly earned crossing helps on the next tide.
  tide?: {
    bridges: number[];
    flares: number[];
    legacy?: boolean;
    work?: boolean;
    night?: { ash: boolean };
    marks?: Record<string, number>;
  };
  boat?: string;
  bridges?: number[];
  turns?: string[];
  ending?: string;
  endings?: string[];
}

// Calls and crews are frozen at launch. A replay of an old quest cannot
// rewrite a boat already on the river.
export function crossing(save: Save) {
  const c = save.choices ?? {};
  const marks = save.tide?.marks ?? save.decisions ?? {};
  const old = !!save.turns?.length && !save.tide?.marks;
  const watch = Array.from({ length: 6 }, (_, r) => balance({ decisions: marks }, r));
  const left = watch.filter(([a, b]) => b - a >= 2).length;
  const right = watch.filter(([a, b]) => a - b >= 2).length;
  const decision = Object.keys(marks).length > 0;
  const east = (marks[38] ?? c.guild43 ?? 0) !== (marks[54] ?? c.guild58 ?? 0);
  const calls = [
    {
      name: 'Mill',
      message:
        'Orren · Call 41. Two crews on the roof. Today’s watch uses a ' +
        (east ? 'heron' : 'fox') +
        ' seal. Ignore yesterday’s mark.',
    },
    {
      name: 'Greywake',
      message: 'Call 72 · Fox seal. Land west of the old school. The east steps are under water.',
    },
    {
      name: 'Old Reed',
      message: 'Call 72 · Heron seal. Land east of the old school. The western pier is gone.',
    },
  ];
  const keeper = c.tide0 === 2 ? 'Senn' : c.tide0 === 1 ? 'Orren' : 'Mara';
  const has = (q: number) =>
    (save.tide?.bridges ?? save.bridges ?? []).some((k) => Math.floor(k / 1000) === q);
  const turns = save.turns ?? [];
  const done = (s: string) => turns.includes(s);
  const sent = turns.filter((k) => k === 'grey' || k === 'mill');
  const resolved = done('east') || done('west');
  const wrong = done(east ? 'west' : 'east');
  const ridge = sent[0] === 'grey';
  const critical = left > right ? 'mill' : right > left ? 'ridge' : undefined;
  const pledged = Object.keys(c).filter((k) => k.startsWith('guild')).length;
  const ready = pledged >= 3 || has(55);
  const supplies = ready && (!critical || critical === (ridge ? 'ridge' : 'mill'));
  const held = done('lift') || done('carry') || done('tether');
  const school = done('carry') || done('tether');
  const pilot = done('lift') || done('tether') || done('skiff');
  // The final count tests the chosen route AND the actual passengers.
  // Both bogeys are plausible on a different voyage.
  const quay = (bank: string) =>
    '72 · ' +
    bank +
    ' · ' +
    (school ? 'Senn and class ashore' : 'Ferry crew ashore, class sheltered on the hill') +
    ' · witnessed';
  const receipts: [string, string][] = [
    ['Roof watch', '41 · Mill crew and pilot ashore · witnessed'],
    ['Reed pier', quay('West')],
    ['Clerk', '72 · Six places booked · signed on departure'],
    ['Mill steps', '41 · Mill crew ashore, pilot on roof · witnessed'],
    ['Greywake steps', quay('East')],
  ];
  const manifest = [pilot ? 0 : 3, east ? 4 : 1];
  const status = [
    'Mill · ' + left + (left === 1 ? ' crew short' : ' crews short'),
    'Ridge · ' + right + (right === 1 ? ' crew short' : ' crews short'),
    ...(critical ? ['The ' + critical + ' needs the first boat to rig a tow.'] : []),
    ready
      ? 'A second crew can tow both groups if the first boat reaches the bank in need.'
      : 'A tow needs three equipped guild plans or the repaired bridge.',
    ...(marks[103] === 0
      ? ['Mara still holds the bell rope. She can block a false all-clear.']
      : marks[103] === 1
        ? ['Orren has the book from the Sentinel. Saving the original costs one beat less.']
        : []),
    ...(decision ? ['Your Vault and Library dispatches determine which seal is current.'] : []),
  ];
  const story = done('count')
    ? [
        ...(done('divert')
          ? ['The empty boat comes in again. This time a small hand holds the rope.']
          : []),
        ...(marks[58] === 0
          ? ['Mara ties the scarf from the mill around her mother’s shoulders.']
          : marks[58] === 1
            ? ['A pupil recognizes the little shoe Senn saved at the hearing.']
            : []),
        pilot
          ? 'Orren finds the missing pilot on the roof.'
          : 'The pilot spends the night above the mill. Orren keeps watch.',
        school
          ? 'The children cross with Senn and light a lamp for the ferry.'
          : 'The pupils stay at school until daybreak. Senn keeps them warm.',
        done('ledger')
          ? 'Mara finds her mother’s name beside a wet thumbprint.'
          : 'Mara starts a new register by hand.',
        done('beacon')
          ? 'The hill can signal the next village.'
          : 'The next village watches a dark tower.',
      ]
    : [];
  return {
    old,
    marks,
    work: save.tide ? !!save.tide.work : !turns.length && marks[73] !== undefined,
    receipts,
    manifest,
    calls,
    wrong,
    resolved,
    east,
    critical,
    ready,
    supplies,
    held,
    ridge,
    school,
    pilot,
    keeper,
    status,
    story,
    left,
    right,
    decision,
    has,
  };
}
