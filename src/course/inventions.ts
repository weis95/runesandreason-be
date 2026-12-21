import type { Challenge } from './incident-rules.js';
import { evaluate, numbers, outcomeFor, type Puzzle, type Work } from './puzzle.js';

const hints: Record<Puzzle['mode'], string> = {
  dispatchers: 'Light a spare before a rush. It warms for one beat before it can clear a call.',
  drift:
    'Each push changes the speed of every later step. Check position after two steps, then brake.',
  keyway: 'Each cut lowers the tooth on the right as well. Start on the left.',
  shelf: 'Refresh an older book before the fourth distinct book arrives to keep it on the shelf.',
  banner: 'Reverse a pair to exchange neighbors. Reverse three to swap the ends.',
  quill: 'Only the top word of each stack can be used. Look at what each word uncovers.',
  beam: 'Follow both rays through each mirror. A turn can send the other light down a different path.',
  hold: 'A box bridging uneven stacks traps air. Build a level support under the widest crate.',
  trawl:
    'Use a shared catch to narrow down both centers. A net reaches only its immediate neighbors.',
  breakwater: 'Floodwater travels in four directions. Close narrow channels upstream.',
  beads:
    'Meet both row totals. Then move a bead within a row to fix the first column and diagonal.',
  rubric:
    'One mark changes the score of everyone who has that feature. Start with the simplest case.',
  pools:
    'Each pair becomes its mean. Find a matching pair in the goal to work out the final exchange.',
  crane: 'Load a spare post before lifting the buried item. The bottom letter comes first.',
  cast: 'Adjust height for the gate first. The late gust corrects the landing without changing the gate.',
  mosaic: 'Begin with a corner. Only one wheel can move its tile.',
  flush:
    'A read reuses a saved copy. Refresh the right reader and empty the destination before asking again.',
  seating:
    'Reverse each pair. The first pair should change winners. The control must produce the same winner twice.',
  silence:
    'Measure an echo where only one channel is playing. Leave the two distant voices untouched.',
  canal: 'Follow matching names from the passenger boat to the local flood rule.',
  patrol: 'A tent can hear one step along a path. Put it between several villages.',
  blind:
    'Start with two different training voices. Keep every rehearsal and duplicate out of the test window.',
  parallax: 'Compare the same bank from the same viewpoint. Change only the color of the flag.',
  passage: 'Correct each clock against the common bell before you mark the voyage.',
  lineage:
    'A translated report has the same source as its original. Follow the chain all the way back.',
  overlay: 'Match the direction from the tower to the pier before moving the map. The edges wrap.',
  appeal: 'Compare each district against its own earlier score. Start with the largest deficit.',
  cross:
    'Plan backwards from a landing. The stepping stones change on every move. You must pass the star.',
  ice: 'Look for a wall that stops you beside a turn. A brass stud stops a slide even without a wall.',
  pour: 'Pour into the smallest vessel to leave an exact remainder. You can step back without wasting a turn.',
  circuit: 'Work from the least connected light. A second pulse cancels the first.',
  switch:
    'Follow one colored line all the way down. Switching early changes what reaches every later junction.',
  prism:
    'The two windows read the same rings. Use the second window to distinguish repeated letters.',
  signal: 'Start with the tall peaks. A count of three means all three voices coincide there.',
  scale:
    'Park spare weights on the middle peg. Use the difference between two weights to make small changes.',
  shift:
    'Account for the closed beat. Try placing a long job on the side with fewer possible starts.',
  census: 'Start with a column with only one legal row. Adjacent columns cannot use the same row.',
  logic:
    'AND needs both lights, OR needs at least one, XOR needs exactly one. Follow one failing row at a time.',
  cut: 'Try joining short pieces into a longer legal stamp. No part of the strip can be lost.',
  echo: 'Study the call again. Reverse changes the order. A shift moves each note one place and wraps around.',
  survey: 'Count steps along rows and columns. Use the nearest beacon first.',
  veil: 'Both masks can cross. A seal under either mask disappears from the reading.',
  sorter:
    'Start with the records you must keep. Any filter that removes one of those records is too broad.',
};

// Author a working route to establish each measurable goal. Equivalent
// solutions earn exactly the same outcome, including on alternate tools.
export function invention(
  title: string,
  task: string,
  puzzle: Puzzle,
  example: string,
  other?: string,
  effects?: [string, string],
): Challenge {
  const sample = numbers(example),
    second = other ? numbers(other) : undefined;
  const goals = [sample, ...(second ? [second] : [])].map((m) => evaluate(puzzle, m));
  const field: Work = { device: 'work', slots: sample.length, puzzle, goals };
  if (
    !goals[0] ||
    outcomeFor(field, sample) !== 0 ||
    (second && (!goals[1] || outcomeFor(field, second) !== 1))
  )
    throw Error('Unreachable instrument · ' + title);
  return {
    board: {
      kind: 'field',
      field,
      title,
      task,
      hint: hints[puzzle.mode],
      effect: effects?.[0] ?? '',
    },
    sample,
    second,
    effects,
    accepts: (m) => outcomeFor(field, m) >= 0,
    district: (m) => outcomeFor(field, m),
  };
}
