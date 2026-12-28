import { splitTrial, stages } from './campaign.js';
import type { Trail } from './consequences.js';
import { retryAdvice } from './feedback.js';
import { guildTrials } from './guild-trials.js';
import {
  evidenceFor,
  instrument,
  missions,
  missionSolution,
  missionWon,
  parts,
  stagesFor,
  technicalNote,
} from './missions.js';
import { accepts, solution } from './workshops.js';
export const prerequisites = [
  [],
  [0],
  [0],
  [1, 2],
  [1, 2],
  [3, 4, 7],
  [0],
  [6],
  [5],
  [1],
  [3],
  [0],
  [4],
  [7],
];
prerequisites.push(...Array.from(guildTrials.values(), (t) => t.requires));
export const freeIds = [0, 1, 2, 6, 3, 4, 7, 5];
// Every guild quest inherits its entry quest’s Atlas gateway.
export const gateways: (number | undefined)[] = [];
for (const [id, parents] of prerequisites.entries()) {
  if (!freeIds.includes(id)) {
    const parent = parents[0];
    gateways[id] = freeIds.includes(parent) ? parent : gateways[parent];
  }
}
export const guestMarkers = [1, 2, 0, 3, 1, 1, 1, 1];

// Guest save markers remain compatible with the original atlas.
const verdicts = [[1, 2, 0, 1], [0, 2, 1, 3], [1, 3, 0], [1, 1], [0, 1, 3], [], [0, 2, 1], [0, 2]];
export function correctMoves(id: number, moves: number[], trail: Trail = {}) {
  if (id >= 8) return missionWon(id, moves, trail);
  const tail = splitTrial(id, moves);
  if (!tail || !verdicts[id]) return false;
  if (id === 1 && tail.join() === '0,2,1,4') return true;
  return tail.join() === verdicts[id].join();
}
export const winningMoves = prerequisites.map((_, id) => {
  if (id >= 8) return missionSolution(id);
  const verdict = verdicts[id];
  const boards = stages(id);
  const proof = boards.flatMap((board, i) => {
    const moves = solution(board);
    if (!moves) throw new Error('Unsolvable quest ' + id);
    return id === 5 && i === boards.length - 1 ? moves : [...moves, 6];
  });
  return [...proof, ...verdict];
});
export const advanced: Record<number, { evidence: string; instruction: string; lesson: string }> = {
  3: {
    evidence:
      'The reader has room for only two tablets. Both rules on the stand are out of date, and the water is rising.',
    instruction:
      'Find two current tablets. One must explain an ordinary crossing. The other must say what changes in a flood.',
    lesson:
      'The filter removed old laws, but a current burial hymn could still take up a space. Ranking moved the ferry law and its flood exception ahead of the hymn. The reader now sees both parts of the rule. The same two steps help an AI find useful sources before it answers.',
  },
  4: {
    evidence:
      'The gate passed nineteen tests. Every traveler came on a dry night with a clear, unbroken seal. You have three candles left to try something different.',
    instruction:
      'Choose three travelers whose cases those dry crossings never tested. Watch what the ward does with each one.',
    lesson:
      'Threshold three cost nine embers. Five false alarms cost five, and the missed curse cost four. That was the cheapest setting, yet the gate still let someone through in a flood and guessed at a mark it could not read. Always test unusual cases and decide when a person should take over.',
  },
  5: {
    evidence:
      'The Hollow Prior raises his bell. Three seals protect him. Break them before the gate falls.',
    instruction:
      'Keep forged orders out, clear the queue within budget and stop the Prior at the gate.',
    lesson:
      'You kept false orders out, cleared the queue within the coal budget and checked four travelers. The gate needed two checks because a single sign could be copied or borrowed.',
  },
  7: {
    evidence:
      'The crypt is clear. Now the scribe has a new job. It must read the tide table and ring the warning bell.',
    instruction: 'Choose its keys and test every door before you send it downstairs.',
    lesson:
      'The scribe could read the tide table and ring the warning bell. Testing all four doors also showed that it could neither rewrite the table nor take money. Giving a tool just enough permission to finish its job is called least privilege.',
  },
};

for (const id of Object.keys(missions).map(Number)) {
  const board = missions[id][0].board;
  advanced[id] = {
    evidence: board.title,
    instruction: board.task,
    lesson: technicalNote(id),
  };
}

export function resultNote(id: number, trail: Trail = {}, moves?: number[]) {
  if (id >= 8 && moves) {
    const log = evidenceFor(id, moves, trail);
    return [log.at(-1)!.result, ...log.map((entry) => entry.lesson), technicalNote(id, trail)].join(
      ' ',
    );
  }
  if (id === 5 && moves) {
    const ash = moves.slice(3, 5).includes(4);
    return (
      'You kept forged orders out of the archive and met the rush of requests without running out of coal. ' +
      (ash
        ? 'Ash hid the crests. The Prior fooled the Watch but did not know the secret word. The child knew the word but had no witness.'
        : 'The Prior had a real entry under a borrowed name. The child had the right name but no entry.') +
      ' Only the hound and the scribe passed both checks. A single check would have let an impostor through.'
    );
  }
  const end = stagesFor(id, trail)?.at(-1)?.board;
  return end ? end.effect + ' ' + technicalNote(id, trail) : advanced[id]?.lesson;
}

export function retryHint(id: number, trail: Trail = {}, moves: number[] = []) {
  const hints: Record<number, string> = {
    0: 'Trace the question, source and answer. Try the current law at both tides.',
    1: 'The keeper needs the present water level and the law that applies at that level.',
    2: 'Only the first surviving report counts. Leave a seat free by removing an unnecessary ward.',
    3: 'Read both titles on the stand. If either rule has been repealed, check the filter. If a hymn takes up a space, check the ranking.',
    4: 'The old tests already covered travelers on dry nights with clear seals. Rewind the vigil and replace any repeat with a risk the keeper missed.',
    6: 'A missing seal mark calls the entire message into question. With a matching seal, check the sender’s duties before accepting any order.',
    7: 'Read the four door results. Can the scribe check the water and send a warning? Are the doors for changing the table and taking money still locked?',
  };
  const chunks = parts(moves);
  if (id < 8) {
    for (const [i, board] of stages(id, moves).entries()) {
      if (i === chunks.length - 1 || !accepts(board, chunks[i]) || board.instrument === 'gate')
        return board.hint;
    }
    return hints[id];
  }
  const steps = stagesFor(id, trail, moves);
  if (!steps.length) return hints[id];
  // A transcript can end mid-quest. Explain the first unfinished or failed stage.
  const index = steps.findIndex((step, i) => !chunks[i] || !step.accepts(chunks[i]));
  const current = index < 0 ? steps.length - 1 : index;
  const draft = chunks[current] ?? [];
  return retryAdvice(instrument(steps[current], draft), draft);
}
