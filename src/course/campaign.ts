import { BadRequestException } from '@nestjs/common';
import type { Frame } from './encounter-frame.js';
import {
  accepts,
  gate,
  spire,
  trail,
  tribunal,
  watch,
  workshopFrame,
  type Workshop,
} from './workshops.js';

// Quest IDs stay stable for guests, gateway checks and existing certificates.
const workshops: Record<number, Workshop> = {
  3: trail('Rebuild the broken index', 'Marsh', 'Flood law', [
    'Charter → Annex',
    'Marsh → Winter',
    'Winter → Toll',
    'Annex → Flood law',
    'Marsh → Charter',
    'Charter → Toll',
  ]),
  4: tribunal('Set the night watch', 4, [16, 10, 5, 3, 0], [0, 1, 1, 3, 5]),
  7: watch('Seal the flooded crypt', 'Map + Drain + Exit', [
    'Drain + Vault',
    'Map + Drain',
    'Exit + Rewrite',
    'Map',
    'Exit',
    'Vault',
  ]),
};

// The first seal determines the siege. Burning the ash furnace then obscures
// the register, changing the evidence available for the last judgment.
const corruption = watch('I · Corruption', 'Watch + Register + Law', [
  'Watch + Forgery',
  'Watch + Register',
  'Law + Writ',
  'Law',
  'Register',
  'Watch + Law',
]);
const judgment = gate(
  'III · Judgment',
  ['Visible crest', 'Mark in register', 'Name matches bearer', 'Carries a writ'],
  [
    ['Reed child', 'no entry, own name, bright crest and writ', [0, 2, 3], false],
    ['Charcoal hound', 'listed, matched, faded crest, no writ', [1, 2], true],
    ['Bone scribe', 'listed, matched, bright crest, no writ', [0, 1, 2], true],
    ['Hollow Prior', 'listed, borrowed name, bright crest and writ', [0, 1, 3], false],
  ],
  'Look at the hound’s record first. Which two checks can it pass despite the faded crest and missing writ?',
  'Turn the gate against him',
);
const ashJudgment = gate(
  'III · Judgment in the dark',
  ['Knows the countersign', 'Carries a writ', 'Rings the bell', 'Watch vouches'],
  [
    ['Reed child', 'knows the word, carries a writ, no witness', [0, 1], false],
    ['Charcoal hound', 'barks the word, Watch confirms', [0, 3], true],
    ['Bone scribe', 'speaks the word, carries a writ, Watch confirms', [0, 1, 3], true],
    ['Hollow Prior', 'rings the bell, carries a writ, fools the Watch', [1, 2, 3], false],
  ],
  'Ash has hidden the marks. Compare what the hound can prove with what the child and the Prior can each prove.',
  'Turn the gate against him',
);
function siege(heavy: boolean) {
  return spire(
    'II · Siege',
    heavy ? 56 : 48,
    heavy ? 12 : 10,
    [32, 25, 16, 22, 27],
    [6, 5, 4, 4, 6],
  );
}
const intents = [
  'He plants a forged writ. Link the Watch to the register for a quiet alarm, or to the law for a stronger siege.',
  'He floods the archive with petitions. If the queue grows, the gate falls.',
  'The Prior has a borrowed crest. Find two checks that let the hound and scribe through while stopping the Prior and the child.',
];
export function stages(id: number, moves: number[] = []): Workshop[] {
  if (id === 5)
    return [
      corruption,
      siege(moves.slice(0, 2).includes(5)),
      moves.slice(3, 5).includes(4) ? ashJudgment : judgment,
    ];
  return workshops[id] ? [workshops[id]] : [];
}
export function splitTrial(id: number, moves: number[]) {
  let start = 0;
  for (const board of stages(id, moves)) {
    const end = start + board.slots;
    if (!accepts(board, moves.slice(start, end))) return undefined;
    if (id === 5 && board.instrument === 'gate') return end === moves.length ? [] : undefined;
    if (moves[end] !== 6) return undefined;
    start = end + 1;
  }
  return moves.slice(start);
}

export function campaignFrame(
  id: number,
  moves: number[],
  trial: (draft: number[]) => Frame,
): Frame {
  let start = 0;
  const boards = stages(id, moves);
  for (const [phase, board] of boards.entries()) {
    const seal = moves.indexOf(6, start);
    const draft = moves.slice(start, seal < 0 ? undefined : seal);
    const final = id === 5 && phase === boards.length - 1;
    if (
      draft.length > board.slots ||
      new Set(draft).size !== draft.length ||
      draft.some((i) => !Number.isInteger(i) || i < 0 || i >= board.tools.length) ||
      (seal >= 0 && final)
    )
      throw new BadRequestException('Invalid workshop move.');
    if (seal < 0 || !accepts(board, draft)) {
      const failed = seal >= 0;
      const frame = workshopFrame(board, draft, moves.slice(0, start), final);
      return {
        ...frame,
        phase,
        failed,
        attack:
          id === 5
            ? board === ashJudgment
              ? 'Ash blots out the crests. The Prior rings his bell to drown out the countersign. Listen to the witnesses.'
              : intents[phase]
            : undefined,
        message: failed ? board.hint : undefined,
        progress: (id === 5 ? 'Seal ' + (phase + 1) + ' of 3 · ' : '') + frame.progress,
      };
    }
    start = seal + 1;
  }
  const frame = trial(moves.slice(start));
  const prefix = moves.slice(0, start);
  return {
    ...frame,
    actions: frame.actions.map((a) => ({ ...a, moves: [...prefix, ...a.moves] })),
  };
}
