import { lab, mask, sort, type Challenge } from './incident-rules.js';
import { invention } from './inventions.js';
import { ashVoices, mountain, summer } from './investigations.js';

// Each guild changes a case in its partner district. Players can encounter
// either guild first and can retest a policy by replaying the other case.
const routes: Record<number, [number, Challenge, Challenge]> = {
  18: [43, mountain, summer],
  38: [
    28,
    mask(
      'The ridge word',
      'Your winter mirror understands the ridge word “ebb”. Keep the four strips that prevent an early launch.',
      ['Only', 'please', 'launch', 'at', 'ebb', 'now'],
      [0, 2, 3, 4],
      'The water has to recede before launch.',
      'Senn reads the warning back in his own dialect.',
    ),
    mask(
      'The pupil forgets',
      'Your lightweight pupil lost the local word for ebb. Rebuild the same restriction in five plain words.',
      ['Wait', 'until', 'the', 'water', 'almost', 'falls'],
      [0, 1, 2, 3, 5],
      'The end of the warning must release the boat.',
      'A child at the tower reads the order aloud. The pilot waits.',
    ),
  ],
  52: [
    103,
    sort(
      'A witness at each end',
      'Your two-signature rule requires a current dock record and a separate witness. Decide which rescues you can close.',
      ['Close', 'Reopen'],
      [
        ['Today’s register only', 1],
        ['Dock log and independent pilot today', 0],
        ['Launch and departure clerk', 1],
        ['Two copies of the dock log', 1],
        ['Shore record and passenger today', 0],
      ],
      'Two copies can come from one source. Check what each person saw.',
      'One witness reports an empty bench. Mara reopens the case.',
    ),
    sort(
      'The pilot’s remit',
      'Your pilot can dispatch only to the mill. Use current local orders to decide which calls can proceed.',
      ['Dispatch', 'Ask'],
      [
        ['Mill order signed today', 0],
        ['Expired mill order', 1],
        ['Ridge call today', 1],
        ['New mill exception signed locally', 0],
        ['Oral rumor at the mill', 1],
      ],
      'Both authority and scope matter.',
      'The ridge call goes to Senn instead of the mill pilot.',
    ),
  ],
  95: [
    58,
    invention(
      'Join by voyage',
      'Your two ledgers share trip codes. Count the households by voyage without carrying names into the second book.',
      { mode: 'beads', labels: ['Boat A', 'Boat B', 'Home', 'Across'] },
      '1231',
      undefined,
      ['Two books agree without exposing a single address.', ''],
    ),
    invention(
      'A count at the landing',
      'Your live register already groups people. Check the household totals for the two confirmed arrivals before the ledger closes.',
      { mode: 'beads', labels: ['Early', 'Late', 'Home', 'Across'] },
      '2322',
      undefined,
      ['Mara counts the households on land and seals the names.', ''],
    ),
  ],
  61: [
    88,
    lab(
      'The interrupted queue',
      'Your early alarm interrupts a shift. Move 25 messages while keeping the longest wait at four beats or less.',
      ['Batch', 'Wait'],
      [
        ['Two', 'Four', 'Eight'],
        ['Send now', 'Fill first'],
      ],
      ['Messages', 'Latency'],
      [25, 4],
      [
        [20, 2],
        [25, 4],
        [31, 5],
        [38, 8],
        [39, 9],
        [45, 13],
      ],
      'A short queue can afford a small wait.',
      'The bell interrupts the crew before the duplicate launches.',
    ),
    lab(
      'A second set of eyes',
      'Your independent count doubles the traffic. Move 38 messages with a maximum wait of eight beats.',
      ['Batch', 'Wait'],
      [
        ['Two', 'Four', 'Eight'],
        ['Send now', 'Fill first'],
      ],
      ['Messages', 'Latency'],
      [38, 8],
      [
        [20, 2],
        [25, 4],
        [31, 5],
        [38, 8],
        [39, 9],
        [45, 13],
      ],
      'An eight-call batch leaves the first caller waiting too long.',
      'Both clerks receive a complete list before departure.',
    ),
  ],
  85: [
    73,
    lab(
      'Appeals at the ridge',
      'Your priority lane leaves only one manual review slot. Cover nine cases and allow at most two errors.',
      ['Abstention', 'Reviewer'],
      [
        ['Never', 'Borderline', 'Most'],
        ['Off', 'On'],
      ],
      ['Cases covered', 'Errors'],
      [9, 2],
      [
        [10, 4],
        [10, 2],
        [8, 2],
        [8, 1],
        [4, 0],
        [5, 0],
      ],
      'One manual review means nine cases must stay in the automatic queue.',
      'The tower handles the rush. Two mistakes remain for the morning appeal.',
    ),
    lab(
      'A spare hand at the mill',
      'Your warm reserve offers five manual reviews. Cover at least five cases automatically with no errors.',
      ['Abstention', 'Reviewer'],
      [
        ['Never', 'Borderline', 'Most'],
        ['Off', 'On'],
      ],
      ['Cases covered', 'Errors'],
      [5, 0],
      [
        [10, 4],
        [10, 2],
        [8, 2],
        [8, 1],
        [4, 0],
        [5, 0],
      ],
      'Choose how many uncertain cases the extra crew can take.',
      'The mill crew hears the remaining five names in person.',
    ),
  ],
};
const widePool = mask(
  'The fifth continuation',
  'Your earlier choice sent two extra symbols. Three of the six spaces must stay free for a reply. Keep the words that say exactly what is forbidden and where.',
  ['Never', 'quickly', 'enter', 'Greywake', 'please', 'today'],
  [0, 2, 3],
  'Keep the word that reverses the order.',
  'Senn cuts the polite ending. The warning still keeps the boats away.',
);
export interface Trail {
  decisions?: Record<string, number>;
  letters?: Record<string, string>;
  choices?: Record<string, number>;
  flares?: number[];
  mirror?: 'double' | 'fivefold';
  ash?: boolean;
  widePool?: boolean;
}
export function policyFor(id: number, trail: Trail) {
  const pair = routes[id];
  return pair ? trail.choices?.['guild' + pair[0]] : undefined;
}
export function consequence(id: number, trail: Trail) {
  if (id === 8 && trail.ash) return ashVoices;
  if (id === 36 && (trail.decisions?.[34] === 1 || trail.widePool)) return widePool;
  const pair = routes[id];
  if (!pair) return undefined;
  const policy = policyFor(id, trail);
  return policy === 0 ? pair[1] : policy === 1 ? pair[2] : undefined;
}

export function partnerQuest(boss: number) {
  const match = Object.entries(routes).find(([, route]) => route[0] === boss);
  return match ? Number(match[0]) : undefined;
}
