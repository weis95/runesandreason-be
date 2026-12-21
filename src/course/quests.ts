import { splitTrial, stages } from './campaign.js';
import type { Trail } from './consequences.js';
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
import { solution } from './workshops.js';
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
  8: {
    evidence:
      '“Every oath on the page,” says the apprentice. The mirror recites the lot. The smith closes the book.',
    instruction:
      'Which test would tell her whether the mirror learned anything it can use on tomorrow’s oaths?',
    lesson:
      'The oaths a mirror studied can reward memorization. A held-out test set uses representative cases kept out of training and tuning. Keep copies of training oaths out of that set too, or the exam quietly becomes a memory test.',
  },
  9: {
    evidence:
      'The door has sixteen token slots. “It’s only nine words,” the keeper says as the lock refuses the inscription.',
    instruction: 'What would tell the keeper how many slots those nine words actually need?',
    lesson:
      'A tokenizer cuts text into the pieces a model processes. A single word may take several slots. Count the encoded prompt with the model’s tokenizer and leave enough of the shared budget for its reply.',
  },
  10: {
    evidence:
      '“Where can I take my boat?” asks a pilgrim. The relevant charter calls it a ferry. Looking up the word “boat” found nothing.',
    instruction:
      'Which search would find a promising passage and let the clerk check it before answering?',
    lesson:
      'Embeddings can bring “boat” close to “ferry” even when the words differ. The clerk still has to check the charter’s date and authority. Retrieval-augmented generation gives the model the selected passage when it answers.',
  },
  11: {
    evidence:
      'The first rune takes ten seconds to appear. The keeper’s log accounts for all ten. Nine were spent waiting for a worker and one getting the first token ready.',
    instruction: 'What should she measure before deciding how many workers to hire?',
    lesson:
      'Most of this time to first token was queue time. Compare arrival rate, queue depth and serving capacity at the busy hour. Faster decoding after the first token would leave the original nine-second wait untouched.',
  },
  12: {
    evidence:
      'One curse in a hundred crossings. A ward that calls every crossing safe has just collected ninety-nine marks for accuracy.',
    instruction: 'Which tally would reveal whether the ward can actually catch a curse?',
    lesson:
      'The ward caught none of the real curses. Its recall was zero despite 99% accuracy. Count what fraction of real dangers you catch, then check how many safe travelers your alarms stop as well.',
  },
  13: {
    evidence:
      'The spirit was hired to read one harbor ledger. On the last page, a note orders it to send away the contents of the treasury.',
    instruction:
      'If the spirit mistakes the note for an order, what would still protect the treasury?',
    lesson:
      'An instruction hidden in retrieved material is an indirect prompt injection. Limiting the reading tool to the assigned ledger keeps the treasury out of reach even if the model treats that note as an order.',
  },
  3: {
    evidence:
      'The lector runs a finger over two tablets and pushes the rest away. There is room on its stand for an ordinary ferry law and a flood exception. Both tablets on it now have been repealed.',
    instruction: 'Find two current tablets that together cover an ordinary crossing and a flood.',
    lesson:
      'Filtering removed repealed laws. Ranking by relevance put the ferry law and its flood exception on the stand, ahead of the burial hymn. You changed the input to the model through retrieval, without touching its weights.',
  },
  4: {
    evidence:
      'Nineteen pilgrims with clear, intact seals crossed on dry nights. Nineteen silver marks on the ward. “It works,” says the keeper. You take the last three candles from the shelf.',
    instruction:
      'Choose three travelers whose cases those dry crossings never tested. Watch what the ward does with each one.',
    lesson:
      'The ward wrongly admitted a flood pilgrim, correctly held a traveler with a broken seal and guessed at an unreadable mark. Those three results uncovered failures hidden by the easy cases. A useful evaluation also tests when the system should defer to a person.',
  },
  5: {
    evidence:
      'The Hollow Prior raises his bell. Three seals protect him. Break them before the gate falls.',
    instruction: 'Turn his own oracle against him.',
    lesson:
      'You kept the false writ out of retrieval, provisioned enough capacity to serve the queue and tested the gate against four different travelers. No single sign could prove a traveler’s identity. The ferryman brings the last of the pilgrims home.',
  },
  7: {
    evidence:
      'The bone scribe holds out one hand. Its errand is scratched into the wrist bone. Read the tide table. Ring the warning bell. It has no other business in the crypt.',
    instruction: 'Choose its keys and test every door before you send it downstairs.',
    lesson:
      'Your scribe could read the tides and ring the warning. Its keys could neither alter the table nor open the treasury. You checked least privilege in both directions, testing the actions that should work and the ones that should be refused.',
  },
};

for (const trial of guildTrials.values()) {
  advanced[trial.id] = {
    evidence: missions[trial.id][0].board.task,
    instruction: '',
    lesson: trial.lesson,
  };
}

export function resultNote(id: number, trail: Trail = {}, moves?: number[]) {
  if (id >= 8 && moves)
    return evidenceFor(id, moves, trail).at(-1)!.result + ' ' + technicalNote(id, trail);
  const end = stagesFor(id, trail)?.at(-1)?.board;
  return end ? end.effect + ' ' + technicalNote(id, trail) : advanced[id]?.lesson;
}

export function retryHint(id: number, trail: Trail = {}, moves: number[] = []) {
  const hints: Record<number, string> = {
    0: 'Trace the question, source and answer. Try the current law at both tides.',
    1: 'The keeper needs the present water level and the law that applies at that level.',
    2: 'Only the first surviving report counts. Leave a seat free by removing an unnecessary ward.',
    3: 'Read the two tablets on the stand. Are both current, and do they cover both crossing conditions?',
    4: 'Those nineteen dry crossings already have their marks. Spend your three candles where the ward has yet to prove itself.',
    5: 'Look at the gate’s rulings. Which test stops the Prior while still admitting the hound and scribe?',
    6: 'File signed evidence, isolate the unsigned writ and refuse orders outside the errand.',
    7: 'Test every door. Which two actions does the errand written on the scribe’s wrist require?',
    8: 'Tomorrow’s oaths are new. Could a mirror pass this test just by recalling the training book?',
    9: 'The keeper’s slots take tokens. A letter, a word and a token can each use a different amount of space.',
    10: '“Boat” and “ferry” describe similar things. Finding a possible charter is only the first part of the clerk’s job.',
    11: 'Nine seconds passed before a worker even picked up the petition. What would explain a wait at that point?',
    12: 'Set aside the safe travelers for a moment. Did the one traveler carrying a curse ever set off the bell?',
    13: 'Assume the spirit obeys the note. Which restriction would the treasury itself still enforce?',
  };
  const stage = stagesFor(id, trail, moves).at(-1);
  return stage ? instrument(stage, parts(moves).at(-1)!).hint : hints[id];
}
