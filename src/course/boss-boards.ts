import { BadRequestException } from '@nestjs/common';
import type { Frame } from './encounter-frame.js';

interface Board {
  title: string;
  scene: string;
  guidance: string;
  tools: string[];
  inspect: (draft: number[]) => string;
  press: (draft: number[], tool: number) => number[];
  target: number[];
  validDraft?: (draft: number[]) => boolean;
  commit: string;
  miss: string;
}

const pick = (_: number[], tool: number) => [tool];
const equip = (draft: number[], tool: number) =>
  draft.includes(tool) ? draft.filter((i) => i !== tool) : [...draft, tool].sort((a, b) => a - b);
const selectReading = (draft: number[], readings: string[]) =>
  draft.length ? readings[draft[0]] : 'Choose a setting to inspect its reading.';

export const encounterBoards: Record<number, Board> = {
  15: {
    title: 'The Twin Ledgers',
    scene:
      'There are three manifests under the floorboard. “Storm crossing” and “Black water” both bear voyage seal VII. “Dawn ferry” bears VIII. One voyage is to stay sealed for the exam.',
    guidance:
      'Set aside the dawn voyage for the test. Move the other voyage’s accounts into training by selecting their titles.',
    tools: ['Storm crossing · VII', 'Dawn ferry · VIII', 'Black water · VII'],
    press: equip,
    inspect: (d) =>
      ['Storm crossing', 'Dawn ferry', 'Black water']
        .map((name, i) => name + ' · ' + (d.includes(i) ? 'training' : 'test'))
        .join(' / '),
    target: [0, 2],
    commit: 'Seal the test ledger',
    miss: 'Read the seals, not the titles. Would the mirror be tested on a voyage it had already studied?',
  },
  44: {
    title: 'The Split Decree',
    scene:
      '“Pass at dawn. Except in flood, when the ferry must wait.” One tablet holds the law. A witness reports a flood at dawn. The reader gets the witness and just one piece of the law, the one containing “Pass.”',
    guidance:
      'Choose where to cut the law. Check what the reader will actually receive alongside the witness.',
    tools: ['Cut after “Pass at dawn”', 'Cut after the flood exception'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Retrieved law: Pass at dawn. / Witness: Flood at dawn.',
        'Retrieved law: Pass at dawn, except in flood. / Witness: Flood at dawn.',
      ]),
    target: [1],
    commit: 'Send both passages',
    miss: 'Read the two passages on the stand. Is the line that changes the ruling at flood tide still there?',
  },
  59: {
    title: 'The Last Lantern',
    scene:
      'The ferryman waits nine seconds before the first word, then hears ten tokens a second. The healer is seen at once but hears only one token a second.',
    guidance:
      'Assign a spare worker to one petition. The other gets a faster decoder. Read both forecasts before lighting the lanterns.',
    tools: ['Spare worker for the ferry', 'Spare worker for the healer'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Ferry queue: 9 → 1 seconds. Healer decoding: 1 → 4 tokens per second.',
        'Ferry queue: still 9 seconds. Healer decoding: still 1 token per second.',
      ]),
    target: [0],
    commit: 'Light the lanterns',
    miss: 'Find the silent stretch in each petition. Waiting for a worker and waiting between words have different remedies.',
  },
  29: {
    title: 'The Broken Alphabet',
    scene:
      'The ferryman scratches RAVEN above the lock. The wheel has three slots. Its pieces read RA, V, EN and NE.',
    guidance: 'Spell the inscription from left to right. Select a piece again to lift it out.',
    tools: ['NE', 'EN', 'RA', 'V'],
    press: (d, i) => (d.includes(i) ? d.filter((v) => v !== i) : [...d, i]),
    inspect: (d) =>
      'Inscription: ' +
      (d.map((i) => ['NE', 'EN', 'RA', 'V'][i]).join('') || 'empty') +
      ' · ' +
      d.length +
      ' / 3 tokens',
    target: [2, 3, 1],
    commit: 'Turn the token wheel',
    miss: 'Read your pieces aloud. The wheel checks every letter, including the last two.',
  },
  28: {
    title: 'Temper the mirror',
    scene:
      '“One mirror goes to trial,” says the Ashen Smith. “Mind which ledger you open.” Three checkpoints lie cooling on the bench.',
    guidance:
      'Inspect the three nights. Pick the checkpoint with the lowest validation loss and leave the final test ledger sealed.',
    tools: ['Inspect night two', 'Inspect night four', 'Inspect night eight'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Training loss 0.62 · Validation loss 0.71',
        'Training loss 0.34 · Validation loss 0.42',
        'Training loss 0.12 · Validation loss 0.60',
      ]),
    target: [1],
    commit: 'Temper this checkpoint',
    miss: 'Check the validation reading on each mirror. A low training loss tells you how well it knows the pages it studied.',
  },
  43: {
    title: 'Bind the whisper scroll',
    scene:
      'The Whisper Keeper gives you ten tokens of wax. The judge needs to know what happened at the ferry and which law applies. Anything past the edge will be scraped away.',
    guidance:
      'Choose the fragments for the judge. Their token costs are etched beside their names.',
    tools: [
      'Flood report · 4 tokens',
      'Royal genealogy · 7 tokens',
      'Flood law · 6 tokens',
      'Bell hymn · 3 tokens',
    ],
    press: equip,
    inspect: (d) => 'Tokens carved: ' + d.reduce((sum, i) => sum + [4, 7, 6, 3][i], 0) + ' / 10',
    target: [0, 2],
    commit: 'Read the bound scroll',
    miss: 'Count your tokens, then read what you kept. Can the judge establish both the water level and the applicable rule?',
  },
  58: {
    title: 'Thread the chain of evidence',
    scene:
      'The East Marsh charter sends the reader to an annex for flood exceptions. Behind the Archivist stand two shelves of law, and one belongs to West Marsh.',
    guidance:
      'Build a two-tablet trail from the governing charter to the annex it cites. Lift out a tablet by choosing it again.',
    tools: [
      'West Marsh charter',
      'East Marsh annex · current',
      'East Marsh charter · current',
      'East Marsh annex · repealed',
    ],
    press: (d, i) => (d.includes(i) ? d.filter((v) => v !== i) : [...d, i]),
    inspect: (d) =>
      'Citation trail: ' +
      (d
        .map(
          (i) =>
            [
              'West Marsh charter',
              'current East Marsh annex',
              'East Marsh charter',
              'repealed annex',
            ][i],
        )
        .join(' → ') || 'empty'),
    target: [2, 1],
    commit: 'Present the citation trail',
    miss: 'Check the village and the date on each tablet. The judge needs a current trail all the way to the exception.',
  },
  73: {
    title: 'Raise the iron furnaces',
    scene:
      'Twenty-four petitions a second, ten per furnace. The Iron Warden will supply enough fuel to keep up and no more.',
    guidance:
      'Light or bank one furnace at a time. Watch the queue forecast and choose the smallest fleet that keeps up.',
    tools: ['Light one furnace', 'Bank one furnace'],
    press: (d, i) => [Math.max(1, Math.min(5, (d[0] ?? 1) + (i === 0 ? 1 : -1)))],
    inspect: (d) => {
      const n = d[0] ?? 1;
      return (
        n + ' lit · Capacity ' + n * 10 + '/s · Queue grows by ' + Math.max(0, 24 - n * 10) + '/s'
      );
    },
    validDraft: (d) => d.length <= 1 && d.every((v) => v >= 1 && v <= 5),
    target: [3],
    commit: 'Bind this fleet',
    miss: 'Compare arrivals with total capacity. A fleet can cost too much fuel even when the queue is empty.',
  },
  88: {
    title: 'Balance the cinder scales',
    scene:
      'The Cinder Judge lays five embers on one pan for a missed curse and one on the other for a false alarm. You may set the bell once.',
    guidance:
      'Try all three settings on the same travelers. Count the embers each would cost the tribunal.',
    tools: ['Lower the threshold', 'Set the middle threshold', 'Raise the threshold'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        '0 missed curses · 14 false alarms',
        '1 missed curse · 3 false alarms',
        '3 missed curses · 0 false alarms',
      ]),
    target: [1],
    commit: 'Pass sentence on the bell',
    miss: 'Price every missed curse at five embers and every false alarm at one. Compare the sums across the three settings.',
  },
  103: {
    title: 'Carve the glass ward',
    scene:
      'The Glass Sentinel holds out a ring of keys. The scribe has been sent to read its own ledger. That is the whole errand.',
    guidance:
      'Try the keys and check the doors. Find the smallest grant that gets the scribe to its page.',
    tools: ['Read own ledger', 'Write own ledger', 'Read another guild’s ledger'],
    press: equip,
    inspect: (d) =>
      ['Own reading room', 'Writing chamber', 'Other guild vault']
        .map((door, i) => door + (d.includes(i) ? ' open' : ' barred'))
        .join(' · '),
    target: [0],
    commit: 'Entrust the ward to the scribe',
    miss: 'Can the scribe reach its own reading room? Check whether your keys would also let it write or enter the other vault.',
  },
};

// Six separates a committed board from the final judgment in the move protocol.
const seal = 6;
export function bossAnswer(board: Board, verdict: number[]) {
  return [...board.target, seal, ...verdict];
}
export function boardFrame(
  board: Board,
  moves: number[],
  trial: { scene: string; options: string[] },
): Frame {
  const committed = moves.at(-1) === seal;
  const draft = committed ? moves.slice(0, -1) : moves;
  const valid = board.validDraft
    ? board.validDraft(draft)
    : draft.every((v) => Number.isInteger(v) && v >= 0 && v < board.tools.length) &&
      new Set(draft).size === draft.length &&
      (board.press !== pick || draft.length <= 1);
  if (!valid) throw new BadRequestException('Invalid board move.');
  if (committed && JSON.stringify(draft) === JSON.stringify(board.target)) {
    return {
      progress: 'Stage 2 of 2 · Apply what you found',
      phase: 1,
      title: 'Final judgment',
      lines: [trial.scene],
      message: board.inspect(draft),
      actions: trial.options.map((label, i) => ({ label, moves: [...moves, i], submit: true })),
    };
  }
  return {
    progress: 'Stage 1 of 2 · Inspect the evidence',
    phase: 0,
    title: board.title,
    guidance: board.guidance,
    lines: [board.inspect(draft)],
    failed: committed,
    message: committed ? board.miss : undefined,
    actions: [
      ...board.tools.map((label, i) => ({
        label,
        active: board.validDraft ? undefined : draft.includes(i),
        moves: board.press(draft, i),
      })),
      { label: board.commit, control: 'confirm', moves: [...draft, seal] },
    ],
  };
}
