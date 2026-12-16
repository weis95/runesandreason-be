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
  slots?: number;
  fits?: (draft: number[]) => boolean;
  validDraft?: (draft: number[]) => boolean;
  commit: string;
  miss: string;
}

const waxCost = (draft: number[]) => draft.reduce((sum, i) => sum + [4, 5, 6, 3][i], 0);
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
      'Select two reports for training. The remaining report becomes the test. Keep every account of the same voyage together. Select again to remove.',
    slots: 2,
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
      'Select a cut to preview it. Send the shortest passage that preserves the full rule for this crossing.',
    tools: ['Cut after “Pass at dawn”', 'Cut after the flood exception'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Retrieved law: Pass at dawn. / Witness: Flood at dawn.',
        'Retrieved law: Pass at dawn. Except in flood, when the ferry must wait. / Witness: Flood at dawn.',
      ]),
    target: [1],
    commit: 'Send both passages',
    miss: 'Read the two passages on the stand. Is the line that changes the ruling at flood tide still there?',
  },
  59: {
    title: 'The Last Lantern',
    scene:
      'The ferryman queues for nine seconds before the first token, then hears ten tokens a second. The healer is seen at once but hears only one token a second.',
    guidance:
      'Pick one petition for the spare worker. The other gets a faster decoder. Preview each assignment and choose the one that improves both delays.',
    tools: ['Spare worker for the ferry', 'Spare worker for the healer'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Ferry queue: 9 → 1 seconds. Healer decoding: 1 → 4 tokens per second.',
        'Ferry queue: 9 seconds, unchanged. Healer decoding: 1 token per second, unchanged.',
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
    slots: 3,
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
      'The Whisper Keeper gives you ten tokens of wax. The judge needs to know what happened at the ferry and which law applies. The wax can hold up to two fragments.',
    guidance:
      'Choose two fragments totaling at most ten tokens. Select again to remove a fragment and free up wax.',
    slots: 2,
    fits: (d) => waxCost(d) <= 10,
    tools: [
      'Today’s flood report · 4 tokens',
      'Yesterday’s tide report · 5 tokens',
      'Flood law · 6 tokens',
      'Ordinary fare chart · 3 tokens',
    ],
    press: equip,
    inspect: (d) => 'Tokens carved: ' + waxCost(d) + ' / 10',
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
    slots: 2,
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
      'Adjust the number of lit furnaces from one to five. Choose the fewest that can keep up with incoming petitions.',
    tools: ['Light one furnace', 'Put out one furnace'],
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
    guidance: 'Preview each setting on the same travelers. Choose the lowest total cost in embers.',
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
      'Select a key to grant or remove it. Check the doors and give the scribe only the access its errand needs.',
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
  const current = board.validDraft && !draft.length ? [1] : draft;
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
      ...board.tools.map((label, i) => {
        const next = board.press(current, i);
        const unchanged =
          current.length === next.length && current.every((value, j) => value === next[j]);
        return {
          label,
          active: board.validDraft ? undefined : draft.includes(i),
          disabled:
            unchanged ||
            (board.slots !== undefined && next.length > board.slots) ||
            (board.fits !== undefined && !board.fits(next)),
          moves: next,
        };
      }),
      {
        label: board.commit,
        control: 'confirm',
        disabled:
          !current.length ||
          (board.slots !== undefined && draft.length !== board.slots) ||
          (board.fits !== undefined && !board.fits(draft)),
        moves: [...current, seal],
      },
    ],
  };
}
