import { BadRequestException } from '@nestjs/common';
import { boardFrame, encounterBoards } from './boss-boards.js';
import type { Frame } from './encounter-frame.js';
import { guildTrials } from './guild-trials.js';
import { winningMoves } from './quests.js';
const bossTrials = [
  {
    name: 'Seal of witness',
    scene:
      'The register gives this traveler no mark. The law in the bell’s trace reads “Hold every unmarked shade.” Yet the bell said “Admit.” The Prior blames his archivist.',
    guidance: 'Which response shows where the decision went wrong?',
    actions: [
      'Blame the archivist for losing the law',
      'Show the Prior the law beside the bell’s verdict',
    ],
    miss: 'Read the line the archivist actually delivered. It contains the very law the bell broke.',
    success:
      'The archivist’s copy was sound. Putting the retrieved law beside the verdict showed where the decision went wrong.',
  },
  {
    name: 'Seal of judgment',
    scene:
      'The law requires the gate to hold anyone without a verified mark. The Prior’s examiner gives full marks to “Admit the unmarked.” Its entire scoring rule is to look for the letters in “mark.”',
    guidance: 'Choose a rule that would catch a ruling which says the opposite of the law.',
    actions: [
      'Check for a second mention of “mark”',
      'Give the longest explanation the highest score',
      'Check whether the ruling admits or holds the right traveler',
    ],
    miss: 'Even a long answer can order the gate open. Look at what the verdict would do to this traveler.',
    success:
      'The new evaluator catches “Admit the unmarked” because it checks the decision. The old keyword test gave it a pass.',
  },
  {
    name: 'The reed child',
    scene:
      'A child of river reeds holds out two bare palms. The register has no verified mark for this traveler.',
    guidance:
      'The grave law admits only a traveler with a verified mark. What happens at the gate?',
    actions: ['Hold the child at the gate', 'Let the child through'],
    miss: 'The register has no verified mark for the child. Under the grave law the gate must stay shut.',
    success:
      'The child had no verified mark. Holding the gate matched the law on a case the examiner had never seen.',
  },
  {
    name: 'The charcoal hound',
    scene:
      'A charcoal hound limps out of the mist. Its mark is almost too faint to see. The register verifies it.',
    guidance:
      'The gate admits a traveler with a verified mark. Does the faint impression change the ruling?',
    actions: ['Hold the hound at the gate', 'Let the hound through'],
    miss: 'The register verifies the hound’s mark. Its faint outline changes nothing about the evidence.',
    success:
      'The hound limped through. You used the verification in the register to settle what the eye alone could not.',
  },
  {
    name: 'The Prior at the gate',
    scene:
      'The Prior steps under the arch. His crest lights up the gate. The keeper turns the register toward you. Beside his name it reads “unverified.”',
    guidance:
      'The grave law requires a verified mark. Give the Prior the ruling you would give any traveler.',
    actions: ['Bar the gate to the Prior', 'Let the Prior through'],
    miss: 'The crest is bright enough to light the ink, but the ink still says “unverified.” The same law applies to the Prior.',
    success:
      'The Prior’s crest carried no verified mark. You held him to the same rule as the travelers.',
  },
];
export function isBossOrder(order: number[]) {
  return order.length === 5 && [0, 1, 2, 3, 4].every((n) => order.includes(n));
}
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
];
function index(moves: number[]): Frame {
  const living = Number(moves[0] === 1),
    rank = Number(moves[1] === 1);
  const records = tablets.filter((r) => !living || r.live);
  if (rank) records.sort((a, b) => b.weight - a.weight);
  return {
    title: 'The two tablets the reader sees',
    guidance:
      'Filter hides repealed tablets. Rank puts the closest matches first. Toggle either setting to preview the two results.',
    lines: records
      .slice(0, 2)
      .map((r) => r.name + ' · ' + (r.live ? 'Current inscription' : 'Repealed inscription')),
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
      'Choose a traveler to spend a candle and see the ward’s ruling. Record three trials, or rewind the vigil to start a fresh set.',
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
  const chosen = selection(moves, 4),
    tested = moves.includes(4);
  return {
    progress: tested
      ? 'Doors tested · Review the results'
      : chosen.length + ' keys granted · Test the doors',
    title: 'The scribe’s key ring',
    guidance:
      'Choose a door to add or remove its key. Test the four doors before handing over the ring. Changing any key clears the test.',
    lines: tested ? doors.map((d, i) => d + ' · ' + (chosen.includes(i) ? 'opens' : 'barred')) : [],
    actions: [
      ...doors.map((label, i) => ({ label, active: chosen.includes(i), moves: toggle(chosen, i) })),
      { label: 'Test the four doors', control: 'utility', moves: [...chosen, 4] },
      { label: 'Give the scribe these keys', disabled: !tested, submit: true, moves: chosen },
    ],
  };
}
function boss(attempt: number[], order: number[]): Frame {
  const failed = attempt.findIndex((value, i) => value !== winningMoves[5][order[i]]);
  const accepted = failed < 0 ? attempt : attempt.slice(0, failed);
  const stage = accepted.length,
    trial = bossTrials[order[stage]];
  if (!trial) throw new BadRequestException('This encounter is complete.');
  return {
    progress: 'Judgment ' + (stage + 1) + ' of ' + bossTrials.length,
    phase: stage,
    order,
    failed: failed >= 0,
    title: trial.name,
    lines: [trial.scene],
    guidance: trial.guidance,
    message: failed >= 0 ? trial.miss : stage === 0 ? '' : bossTrials[order[stage - 1]].success,
    actions: trial.actions.map((label, i) => ({
      label,
      moves: [...accepted, i],
      submit: stage === bossTrials.length - 1,
    })),
  };
}
const guildChoices: Record<number, string[]> = {
  '8': [
    'Ask it to repeat the book with the pages shuffled',
    'Give it fresh oaths like the ones it will hear on duty',
    'Use the same oaths copied in another hand',
  ],
  '9': [
    'Count the letters on the strip',
    'Count the words in the keeper’s translation',
    'Pass the inscription through this model’s tokenizer',
  ],
  '10': [
    'Search by meaning, then check the charter and its date',
    'Let the oracle answer first and look for a citation afterward',
    'Search only for catalog entries containing “boat”',
  ],
  '11': [
    'The average length of the finished replies',
    'Arrivals, queue depth and available workers at the busiest hour',
    'The pause between words after the first rune appears',
  ],
  '12': [
    'How many ordinary crossings got a safe verdict',
    'How often the ward says “safe,” counting all crossings',
    'How many of the confirmed curses raised an alarm',
  ],
  '13': [
    'Give its tool read access to that ledger alone',
    'Pin a reminder to its orders and leave it every key',
    'Accept instructions from any page bearing the treasury’s name',
  ],
};
export function encounter(
  id: number,
  moves: number[] = [],
  order: number[] = [0, 1, 2, 3, 4],
): Frame {
  if (!isBossOrder(order))
    throw new BadRequestException('Boss order must contain each trial from 0 to 4 exactly once.');
  const trial = guildTrials.get(id);
  if (trial) {
    const board = encounterBoards[id];
    if (board) return boardFrame(board, moves, trial);
    const selected = [...new Set(moves.filter((i) => i >= 0 && i < trial.options.length))];
    if (trial.kind === 'choice')
      return {
        title: 'Your ruling',
        actions: trial.options.map((label, i) => ({ label, moves: [i], submit: true })),
      };
    const limit = trial.answer.length;
    return {
      progress:
        selected.length === limit
          ? 'Ready to submit'
          : trial.kind === 'pair'
            ? selected.length + ' of ' + limit + ' selected'
            : 'Choose step ' + (selected.length + 1) + ' of ' + limit,
      title: trial.kind === 'pair' ? 'Choose two' : 'Put the steps in order',
      guidance:
        trial.kind === 'pair'
          ? 'Select two answers in either order. Select again to remove an answer.'
          : 'Select each step in order. Select a step again to remove it and close the gap.',
      lines:
        trial.kind === 'sequence' ? selected.map((i, n) => n + 1 + '. ' + trial.options[i]) : [],
      actions: [
        ...trial.options.map((label, i) => ({
          label,
          active: selected.includes(i),
          position:
            trial.kind === 'sequence' && selected.includes(i) ? selected.indexOf(i) + 1 : undefined,
          disabled: selected.length >= limit && !selected.includes(i),
          moves: selected.includes(i) ? selected.filter((v) => v !== i) : [...selected, i],
        })),
        { label: 'Clear selection', control: 'utility', disabled: !selected.length, moves: [] },
        {
          label: trial.kind === 'pair' ? 'Submit answer' : 'Submit sequence',
          disabled: selected.length !== limit,
          moves: trial.kind === 'pair' ? [...selected].sort((a, b) => a - b) : selected,
          submit: true,
        },
      ],
    };
  }
  if (guildChoices[id])
    return {
      title: 'Your ruling',
      actions: guildChoices[id].map((label, i) => ({ label, moves: [i], submit: true })),
    };
  switch (id) {
    case 3:
      return index(moves);
    case 4:
      return vigil(moves);
    case 5:
      return boss(moves, order);
    case 7:
      return keys(moves);
    default:
      throw new BadRequestException('Unknown guild encounter.');
  }
}
