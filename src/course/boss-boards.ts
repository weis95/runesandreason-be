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
      'The ferryman brings two manifests. One calls the voyage “the storm crossing”; the other calls it “the night of black water.” Both carry voyage seal VII. A third, the dawn ferry, carries seal VIII.',
    guidance:
      'Build a training pile containing both accounts of voyage VII. Leave voyage VIII in the sealed test pile. Tap a record to move it between piles.',
    tools: ['Storm crossing · VII', 'Dawn ferry · VIII', 'Black water · VII'],
    press: equip,
    inspect: (d) =>
      ['Storm crossing', 'Dawn ferry', 'Black water']
        .map((name, i) => name + ' · ' + (d.includes(i) ? 'training' : 'test'))
        .join(' / '),
    target: [0, 2],
    commit: 'Seal the test ledger',
    miss: 'Read the voyage seals. Two accounts of the same voyage belong together even when their wording differs.',
  },
  44: {
    title: 'The Split Decree',
    scene:
      'Two decrees return on the ferry. The first reads “Pass at dawn. Except in flood, when the ferry must wait.” The second records a flood at dawn. The reader can retrieve only two passages: the rule containing “Pass” and the witness report.',
    guidance:
      'Move the cut in the law. Read the resulting evidence and keep the flood exception with the rule it qualifies.',
    tools: ['Cut after “Pass at dawn”', 'Cut after the flood exception'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Retrieved law: Pass at dawn. / Witness: Flood at dawn.',
        'Retrieved law: Pass at dawn, except in flood. / Witness: Flood at dawn.',
      ]),
    target: [1],
    commit: 'Send both passages',
    miss: 'The reader lost the exception at the chunk boundary. Inspect the law passage before sending it.',
  },
  59: {
    title: 'The Last Lantern',
    scene:
      'Two petitions reach the spire. The ferryman waits nine seconds in a queue, then receives ten tokens per second. The healer starts immediately but receives one token per second.',
    guidance:
      'Each lantern funds one change. Choose which petition gets the spare worker; the other gets a faster decoder. Inspect the predicted traces.',
    tools: ['Spare worker for the ferry', 'Spare worker for the healer'],
    press: pick,
    inspect: (d) =>
      selectReading(d, [
        'Ferry queue: 9 → 1 seconds. Healer decoding: 1 → 4 tokens per second.',
        'Ferry queue: still 9 seconds. Healer decoding: still 1 token per second.',
      ]),
    target: [0],
    commit: 'Light the lanterns',
    miss: 'Find where each petition spends its time. Another worker absorbs queued arrivals; faster decoding changes the pace after generation starts.',
  },
  29: {
    title: 'The Broken Alphabet',
    scene:
      'The ferryman scratches RAVEN on the vault. Its wheel has three slots. Available pieces are RA, V, EN and NE. Letters must appear in order.',
    guidance:
      'Choose pieces in sequence. Tap a chosen piece to remove it. This small wheel represents one tokenizer vocabulary.',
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
    miss: 'Read the inscription from left to right and check the order of its last two letters.',
  },
  28: {
    title: 'Temper the mirror',
    scene:
      'The Ashen Smith offers three mirrors cast on successive nights. Only one may face the sealed test ledger.',
    guidance:
      'Inspect the checkpoints. Choose the lowest validation loss. The sealed test ledger must stay shut during selection.',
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
    miss: 'Compare validation loss across the three nights. Lower training loss can accompany worse performance on unseen records.',
  },
  43: {
    title: 'Bind the whisper scroll',
    scene:
      'The Keeper will erase the end of any scroll longer than ten tokens. A judge needs the pilgrim’s flood report and the law that governs it.',
    guidance:
      'Add or remove fragments. Fit both pieces of evidence inside the ten-token context window.',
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
    miss: 'The ruling needs the flood report and the flood law. Count the tokens and leave unrelated fragments outside the window.',
  },
  58: {
    title: 'Thread the chain of evidence',
    scene:
      'The Archivist demands the law for East Marsh ferry. Its current charter says flood exceptions are listed in the East Marsh annex.',
    guidance:
      'Trace the citation in order. Select the governing charter first and its current annex second. Select a tablet again to remove it.',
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
    miss: 'Start in the correct jurisdiction. Follow the current charter’s reference to the current annex.',
  },
  73: {
    title: 'Raise the iron furnaces',
    scene:
      'Twenty-four petitions arrive each second. Each furnace serves ten. The Warden demands the smallest fleet that keeps the queue from growing.',
    guidance:
      'Light or bank a furnace, read the queue forecast, then bind the smallest sufficient fleet.',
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
    miss: 'Two furnaces fall four petitions per second behind. Each extra furnace costs fuel, so use the first fleet that covers the arrival rate.',
  },
  88: {
    title: 'Balance the cinder scales',
    scene:
      'The Judge charges five embers for each missed curse and one for each false alarm. Choose the bell threshold with the lowest total cost.',
    guidance:
      'Try each threshold against the same crossings. Multiply misses by five, then add false alarms.',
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
    miss: 'Compare the three costs in embers: fourteen, eight and fifteen. A missed curse costs five.',
  },
  103: {
    title: 'Carve the glass ward',
    scene:
      'The Sentinel sends a scribe to read its own ledger. Choose the narrowest grant that lets the errand succeed.',
    guidance:
      'Toggle permissions and inspect which doors open. The scribe must read its own ledger and leave every other door barred.',
    tools: ['Read own ledger', 'Write own ledger', 'Read another guild’s ledger'],
    press: equip,
    inspect: (d) =>
      ['Own reading room', 'Writing chamber', 'Other guild vault']
        .map((door, i) => door + (d.includes(i) ? ' open' : ' barred'))
        .join(' · '),
    target: [0],
    commit: 'Entrust the ward to the scribe',
    miss: 'Check the errand as well as the boundary. Only the scribe’s own reading room should open.',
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
      phase: 1,
      title: 'Final judgment',
      lines: [trial.scene],
      message: board.inspect(draft),
      actions: trial.options.map((label, i) => ({ label, moves: [...moves, i], submit: true })),
    };
  }
  return {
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
      { label: board.commit, moves: [...draft, seal] },
    ],
  };
}
