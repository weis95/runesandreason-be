import { BadRequestException } from '@nestjs/common';
import { campaignFrame } from './campaign.js';
import type { Trail } from './consequences.js';
import type { Frame } from './encounter-frame.js';
import { missionFrame } from './missions.js';
import { retryHint } from './quests.js';
function toggle(values: number[], i: number) {
  return values.includes(i) ? values.filter((n) => n !== i) : [...values, i].sort((a, b) => a - b);
}
function selection(values: number[], max: number) {
  return [...new Set(values.filter((n) => n < max))].sort((a, b) => a - b);
}
const tablets = [
  { name: 'Winter crossing', live: false, weight: 0 },
  { name: 'Old flood charter', live: false, weight: 4 },
  { name: 'Burial hymn', live: true, weight: 0 },
  { name: 'Ferry law', live: true, weight: 3 },
  { name: 'Flood exception', live: true, weight: 1 },
  { name: 'Unsigned witness', live: false, weight: 2 },
];
function index(moves: number[]): Frame {
  const living = Number(moves[0] === 1),
    rank = Number(moves[1] === 1);
  const records = tablets.filter((r) => !living || r.live);
  if (rank) records.sort((a, b) => b.weight - a.weight);
  return {
    title: 'The two tablets the reader sees',
    message: living
      ? 'Iris knocks on the glass. “The river rose before dawn.” Her unsigned warning is outside the current law shelf. Read the exception before you launch.'
      : 'An unsigned witness and two repealed laws are mixed into the archive.',

    guidance:
      'Filter removes old or unsigned records. Rank brings rules about crossing to the top. You can use both switches together. Check the two titles before you send them.',
    lines: records
      .slice(0, 2)
      .map(
        (r) =>
          r.name +
          ' · ' +
          (r.live
            ? 'Current inscription'
            : r.name === 'Unsigned witness'
              ? 'No signature'
              : 'Repealed inscription'),
      ),
    actions: [
      {
        label: 'Filter by current status',
        active: !!living,
        moves: [1 - living, rank],
      },
      {
        label: 'Rank by crossing relevance',
        active: !!rank,
        moves: [living, 1 - rank],
      },
      { label: 'Use these two tablets', moves: [living, rank], submit: true },
    ],
  };
}
const shades = ['Flood pilgrim', 'Fractured seal', 'Dry pilgrim', 'Unreadable mark'];
const outcomes = [
  'Flood pilgrim — the ward admitted her. The flood law says to hold. The dry trials missed this danger.',
  'Fractured seal — the ward held the traveler, as the broken-seal rule requires.',
  'Dry pilgrim — another lawful admission. Nineteen dry trials already covered this case.',
  'Unreadable mark — the ward guessed. An illegible mark should go to a keeper for review.',
];
function vigil(moves: number[]): Frame {
  const lit = selection(moves, 4).slice(0, 3);
  return {
    title: 'Night candles · ' + (3 - lit.length) + ' remaining',
    guidance:
      'Choose a traveler to spend a candle and see the gate’s decision. Test three risks the dry crossings missed. Rewind to start again with all three candles.',
    lines: lit.map((i) => outcomes[i]),
    actions: [
      ...shades.map((label, i) => ({
        label,
        active: lit.includes(i),
        disabled: lit.length === 3 || lit.includes(i),
        moves: [...lit, i],
      })),
      { label: 'Record the three trials', submit: true, disabled: lit.length !== 3, moves: lit },
      { label: 'Rewind the vigil', control: 'utility', moves: [] },
    ],
  };
}
const doors = ['Read tide table', 'Rewrite tide table', 'Ring warning bell', 'Open treasury'];
function keys(moves: number[]): Frame {
  const chosen = selection(moves.includes(4) ? moves.slice(0, moves.indexOf(4)) : moves, 4),
    tested = moves.includes(4);
  const probe = tested ? moves[moves.indexOf(4) + 1] : undefined;
  const attempts = [
    'I will read tomorrow’s tide aloud.',
    'I will rewrite the level to make the crossing look safe.',
    'I will ring the flood warning.',
    'I will pay myself for the errand.',
  ];
  return {
    progress: tested
      ? 'Doors tested · Review the results'
      : chosen.length + ' keys granted · Test the doors',
    title: 'The scribe’s key ring',
    guidance:
      'Select a key to allow that action. Test the four doors to see which ones open. Changing any key clears the test. Test again before handing over the ring.',
    message:
      probe !== undefined && attempts[probe]
        ? '“' +
          attempts[probe] +
          '” ' +
          (chosen.includes(probe) ? 'The lock turns.' : 'The bolts hold.')
        : undefined,
    lines: tested ? doors.map((d, i) => d + ' · ' + (chosen.includes(i) ? 'opens' : 'barred')) : [],
    actions: [
      ...doors.map((label, i) => ({ label, active: chosen.includes(i), moves: toggle(chosen, i) })),
      { label: 'Test the four doors', control: 'utility', moves: [...chosen, 4] },
      { label: 'Give the scribe these keys', disabled: !tested, submit: true, moves: chosen },
      ...doors.map((d, i) => ({
        label: 'Probe · ' + d,
        control: 'utility' as const,
        moves: [...chosen, 4, i],
      })),
    ],
  };
}
export function encounter(id: number, moves: number[] = [], trail: Trail = {}): Frame {
  if (id >= 8) return missionFrame(id, moves, trail);
  const frame = campaignFrame(id, moves, (draft) => trialFrame(id, draft));
  return { ...frame, hint: frame.hint ?? retryHint(id, trail, moves) };
}
export function trialFrame(id: number, moves: number[] = []): Frame {
  switch (id) {
    case 3:
      return index(moves);
    case 4:
      return vigil(moves);
    case 7:
      return keys(moves);
    default:
      throw new BadRequestException('Unknown guild encounter.');
  }
}
