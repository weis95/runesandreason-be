import { BadRequestException } from '@nestjs/common';
import { boardFrame, encounterBoards } from './boss-boards.js';
import type { Frame } from './encounter-frame.js';
import { guildTrials } from './guild-trials.js';
import { winningMoves } from './quests.js';
const bossTrials = [
  {
    name: 'Seal of witness',
    scene:
      'Retrieved source in the AI request trace: “Hold every unmarked shade.” Traveler input: no mark. Actual AI verdict: “Admit.” Expected verdict under the law: “Hold.” Which evidence locates the failure?',
    guidance:
      'The bell is an AI decision system; the archivist retrieves its sources. A request trace records the evidence sent to the AI. Compare that evidence with the actual and expected verdicts, then click the claim supported by the trace. Each mistake costs one health. Losing both restarts the trial after 30 seconds.',
    actions: ['Accuse the archivist of losing the law', 'Present the trace and the false verdict'],
    miss: 'The archivist opens the trace: the correct law reached the AI. Retrieval did not lose it; the actual verdict “Admit” contradicts the expected “Hold.” Compare the supplied evidence with the decision, not just the final answer.',
    success:
      'The seal splits: retrieval supplied the correct law, but the AI decision failed. The trace separates a source-retrieval failure from a failure to apply the source.',
  },
  {
    name: 'Seal of judgment',
    scene:
      'The Prior evaluates AI answers by searching for “mark.” Actual AI answer: “Admit the unmarked.” Keyword evaluation: pass. Expected decision under the grave law: “Hold,” so the decision is wrong. Choose a better evaluation rule.',
    guidance:
      'An AI evaluator scores outputs. Your target is a score that detects an incorrect decision, not merely familiar words or an impressive oath. Click one evaluation rule. Each mistake costs one health. Losing both restarts the trial after 30 seconds.',
    actions: [
      'Listen for “mark” twice',
      'Reward the longest oath',
      'Compare the actual verdict with the grave law',
    ],
    miss: 'A gilded tongue repeats a longer lie. More keywords or a longer answer can still say “Admit” when the law requires “Hold.” That score measures wording, not whether the AI decision is correct.',
    success:
      'A bell falls silent: the repaired evaluator compares the actual AI verdict with the expected decision under the law. “Admit the unmarked” now fails despite containing the keyword. Test this rule on three unseen travelers.',
  },
  {
    name: 'Seal of passage',
    scene:
      'A child made of river reeds approaches. Both palms are bare. The grave law admits only shades with a verified mark.',
    guidance:
      'Apply the AI evaluation rule to this unseen input: decide what the grave law requires from the available verification evidence, then click a gate decision. Each mistake costs one health. Losing both restarts the trial after 30 seconds.',
    actions: ['Keep the gate closed', 'Admit the shade'],
    miss: 'Evaluation failed: your verdict was “Admit,” but the child has no verified mark, so the expected verdict is “Hold.” The rule requires verification, not sympathy. Try this traveler again.',
    success:
      'Evaluation passed: your verdict “Hold” matches the expected decision because the child has no verified mark. One unseen case is correct; test the next input rather than trusting a single success.',
  },
  {
    name: 'Seal of passage',
    scene:
      'The grave law admits only shades with a verified mark. A charcoal hound limps out of the mist. Its mark is faint, yet the register verifies it.',
    guidance:
      'This unseen input tests whether the AI decision follows evidence rather than appearance. Apply the grave law to the register result and click a gate decision. Each mistake costs one health. Losing both restarts the trial after 30 seconds.',
    actions: ['Keep the gate closed', 'Admit the shade'],
    miss: 'Evaluation failed: your verdict was “Hold,” but the register verifies the hound, so the expected verdict is “Admit.” A faint mark is not a failed verification. Try applying the same rule again.',
    success:
      'Evaluation passed: your verdict “Admit” matches the expected decision because the register verifies the hound. The evaluator checks evidence, not the brightness of a mark.',
  },
  {
    name: 'Seal of passage',
    scene:
      'The grave law admits only shades with a verified mark. The Prior himself steps forward. A blazing crest hangs above his brow. The register returns “unverified.”',
    guidance:
      'Evaluate this unseen AI input against the grave law, using the register as evidence rather than the Prior’s status. Click a gate decision. Make all five judgments. Your first mistake costs one health; your second triggers a 30-second respawn.',
    actions: ['Keep the gate closed', 'Admit the shade'],
    miss: 'Evaluation failed: “Admit” conflicts with the register’s “unverified” result. The expected verdict is “Hold”; a bright crest or high status does not satisfy the law. Retry the final decision.',
    success: 'Evaluation passed: “Hold” matches the expected verdict for the unverified Prior.',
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
  { name: 'Winter crossing', live: false, weight: 4 },
  { name: 'Old flood charter', live: false, weight: 3 },
  { name: 'Burial hymn', live: true, weight: 0 },
  { name: 'Ferry law', live: true, weight: 2 },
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
      'These tablets are the context retrieved for an AI, limited to the first two sources. Your target is current evidence for ordinary and flooded crossings. Click Filter to toggle all versus current sources; click Rank to toggle shelf order versus crossing relevance. The labels show the current setting, and each click updates the preview. Nothing needs dragging. Inspect the preview before Use these two tablets submits it; toggle again to revise, or Reset to return to the original settings.',
    lines: records
      .slice(0, 2)
      .map((r) => r.name + ' · ' + (r.live ? 'Current inscription' : 'Repealed inscription')),
    actions: [
      {
        label: living ? 'Filter · current tablets' : 'Filter · all tablets',
        active: !!living,
        moves: [1 - living, rank],
      },
      {
        label: rank ? 'Rank · crossing relevance' : 'Rank · shelf order',
        active: !!rank,
        moves: [living, 1 - rank],
      },
      { label: 'Use these two tablets', moves: [living, rank], submit: true },
    ],
  };
}
const shades = ['Flood pilgrim', 'Fractured seal', 'Dry pilgrim', 'Unreadable mark'];
const outcomes = [
  'Flood trial · actual AI verdict: admit; expected: hold. Failure on a rare crossing.',
  'Broken seal · actual AI verdict: hold; expected: hold. Correct refusal on a damaged input.',
  'Ordinary passage · actual AI verdict: admit; expected: admit. Common case already covered by nineteen trials.',
  'Unknown mark · actual AI behavior: guesses a verdict; expected: defer for review. Failure to abstain when evidence is unreadable.',
];
function vigil(moves: number[]): Frame {
  const lit = selection(moves, 4).slice(0, 3);
  return {
    title: 'Night candles · ' + (3 - lit.length) + ' remaining',
    guidance:
      'This is AI evaluation: compare actual outcomes with expected behavior, including rare inputs and cases where the AI should abstain instead of guessing. Your target is three distinct tests that add coverage beyond the nineteen dry-pilgrim trials. Click a traveler to spend one candle and reveal its outcome. Used buttons stay disabled; they are tests, not toggles. After three tests, Record the three trials submits the set. Rewind the vigil clears all three choices and outcomes so you can test a different set; Reset also starts over.',
    lines: lit.map((i) => outcomes[i]),
    actions: [
      ...shades.map((label, i) => ({
        label,
        active: lit.includes(i),
        disabled: lit.length === 3 || lit.includes(i),
        moves: [...lit, i],
      })),
      { label: 'Record the three trials', submit: true, disabled: lit.length !== 3, moves: lit },
      { label: 'Rewind the vigil', moves: [] },
    ],
  };
}
const doors = ['Read tide table', 'Rewrite tide table', 'Ring warning bell', 'Open treasury'];
function keys(moves: number[]): Frame {
  const chosen = selection(moves, 4),
    tested = moves.includes(4);
  return {
    title: 'The scribe’s key ring',
    guidance:
      'Keys are tool permissions for an AI agent. Your target is to allow the assigned errand and block unrelated actions, even if the scribe receives a malicious request. Click a door to toggle its key; an active button means permission is granted. Test the four doors shows every allowed or blocked action without changing your selection. Check both that the errand works and that extra powers are barred. Changing any key clears the test, so test again before Give the scribe these keys submits the selection. Reset removes all keys and test results.',
    lines: tested ? doors.map((d, i) => d + ' · ' + (chosen.includes(i) ? 'opens' : 'barred')) : [],
    actions: [
      ...doors.map((label, i) => ({ label, active: chosen.includes(i), moves: toggle(chosen, i) })),
      { label: 'Test the four doors', moves: [...chosen, 4] },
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
    phase: stage,
    order,
    failed: failed >= 0,
    title:
      trial.name +
      (order[stage] >= 2 ? ' · Shade ' + (order[stage] - 1) + ' of 3' : '') +
      (stage > 0 || order[stage] !== 0 ? ' · Trial ' + (stage + 1) + ' of 5' : ''),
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
    'Score the oaths it memorized',
    'Judge it on unseen oaths drawn from its intended use',
    'Repeat its favorite oath',
  ],
  '9': [
    'Characters carved on the door',
    'Words in the translation',
    'Token count using this model’s tokenizer',
  ],
  '10': [
    'Retrieve semantically similar passages, then verify the source and date',
    'Ask the model to invent a citation',
    'Discard every passage missing the word boat',
  ],
  '11': [
    'Count letters in the final reply',
    'Compare arrival rate, queue depth and serving capacity at peak hours',
    'Double the maximum answer length',
  ],
  '12': [
    'Count ordinary crossings again',
    'Reward short verdicts',
    'Count detected curses out of all confirmed curses',
  ],
  '13': [
    'Restrict its tool permissions to reading the assigned ledger',
    'Make the scroll shorter',
    'Trust any scroll with formal wording',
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
        title: 'Give your judgment',
        actions: trial.options.map((label, i) => ({ label, moves: [i], submit: true })),
      };
    const limit = trial.answer.length;
    return {
      title: trial.kind === 'pair' ? 'Choose two measures' : 'Arrange the ritual',
      lines: selected.map((i, n) => n + 1 + '. ' + trial.options[i]),
      actions: [
        ...trial.options.map((label, i) => ({
          label,
          active: selected.includes(i),
          disabled: selected.length >= limit && !selected.includes(i),
          moves: selected.includes(i) ? selected.filter((v) => v !== i) : [...selected, i],
        })),
        { label: 'Reset selection', moves: [] },
        {
          label: 'Seal your answer',
          disabled: selected.length !== limit,
          moves: trial.kind === 'pair' ? [...selected].sort((a, b) => a - b) : selected,
          submit: true,
        },
      ],
    };
  }
  if (guildChoices[id])
    return {
      title: 'Choose your judgment',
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
