import type { Challenge } from './incident-rules.js';
import { evaluate, numbers, outcomeFor, type Puzzle, type Work } from './puzzle.js';

// Send only the two nudges with a board. Explanations belong in the completed case.
export const workGuides: Record<Puzzle['mode'], { hint: string; lead: string; why: string }> = {
  dispatchers: {
    hint: 'Find the busiest beat. A spare needs a full beat to warm up before it can take a call.',
    lead: 'For each spare you need, light a flame one beat early and keep it lit through the rush. Check the peak queue as well as the coal left.',
    why: 'A flame that stayed lit for two beats gave you help on the second beat. Timing those overlaps kept the queue and fuel use at the requested levels.',
  },
  drift: {
    hint: 'Try a push of zero and watch the speed. The mirror keeps moving until you change its speed again.',
    lead: 'Plan the first two pushes to reach the halfway mark. Use the last two to adjust both the final position and the speed.',
    why: 'Each push changed the speed before the mirror moved. Your first two moves reached the middle mark and the next two brought it to the required finish and speed.',
  },
  keyway: {
    hint: 'Look at the leftmost tooth. Only a cut there can lower it, and that cut also lowers its neighbor.',
    lead: 'Work from left to right. At each tooth, subtract the cut you already made next door before deciding how much more to remove.',
    why: 'You accounted for the overlap between neighboring cuts. Each tooth ended at its required height, including the teeth affected by two cuts.',
  },
  shelf: {
    hint: 'When you read a fourth different book, the oldest one on the shelf drops off. Which book can you afford to lose?',
    lead: 'Choose the books you want to keep at the end. Read the others early. Reading a book again makes it the newest one on the shelf.',
    why: 'The shelf kept the three most recently used titles. Your reading order covered every title and left the required books ready in the right order.',
  },
  banner: {
    hint: 'Find the first flag in the wrong place. Which section could bring the right flag to that end?',
    lead: 'Reversing two flags swaps neighbors. Reversing three swaps the ends while leaving the middle flag where it is.',
    why: 'Each move reversed a whole section. Your reversals put the flags in order even when two sections overlapped.',
  },
  quill: {
    hint: 'Read the next word you need. Which pile has it on top, and what would taking it uncover?',
    lead: 'If the word you need is buried, look one word earlier in the sentence. Can that earlier choice uncover it in time?',
    why: 'You took each word when it reached the top of its pile. The words came out in the required order without skipping any hidden ones.',
  },
  beam: {
    hint: 'Trace one ray from the edge. Notice which mirrors it touches before you turn one.',
    lead: 'Set a route for the first ray, then trace the second. If both use a mirror, check both exits every time you turn it.',
    why: 'The same mirror settings guided both rays. Following each path from its entrance gave the requested pair of exits.',
  },
  hold: {
    hint: 'A wide crate stops when any part of it lands. Look underneath it for empty spaces.',
    lead: 'Check the supports under the widest piece. A lower column beside a high one leaves a gap when you bridge them.',
    why: 'Your pieces built the required heights across all five columns. The supports under each piece also left the right number of empty spaces.',
  },
  trawl: {
    hint: 'Start with a letter that both nets need. Each center must be on that letter or one step away along a row or column.',
    lead: 'After placing the first net, compare its extra catches with the target. Move the second net to put shared letters in the Both group.',
    why: 'Each net reached its center and the four neighboring directions. Where the nets overlapped, you counted a catch once in the shared group.',
  },
  breakwater: {
    hint: 'Trace the water from its source to each house. Diagonal gaps do not carry water.',
    lead: 'Look for narrow openings shared by several routes. Block one, then trace the flood again to catch a path around it.',
    why: 'Water could spread only through connected open squares. Your two barriers cut the routes that would have flooded the houses you needed to protect.',
  },
  beads: {
    hint: 'Start with the two row totals. Which cells also count toward the left column or the diagonal?',
    lead: 'Move one bead across a row. Its row total stays the same, so you can adjust the other two counts without losing that total.',
    why: 'The same bead can count toward a row and another total. Your four cells satisfied the row, column and diagonal counts at the same time.',
  },
  rubric: {
    hint: 'Start with the row that has the fewest different marks. A zero means that rule has no effect on this row.',
    lead: 'Compare two rows that have a similar mark. Change one weight and see how much each total moves. Negative marks take points away.',
    why: 'You applied the same weights to every row. Multiplying each mark by its weight and adding across the row gave the requested scores.',
  },
  pools: {
    hint: 'Every exchange leaves two equal amounts. Look for an equal pair in the goal.',
    lead: 'Work backward from the last equal pair. Two values of 6 could have come from 4 and 8 because their total stayed at 12.',
    why: 'Each pair shared its combined amount equally. The exchanges changed where the supply went while keeping the overall total fixed.',
  },
  crane: {
    hint: 'Read each stack from bottom to top. The last letter must move before you can reach the one below it.',
    lead: 'Keep a spare space for anything sitting above the case you need. Build each destination from its bottom letter upward.',
    why: 'You moved only exposed cases and kept each stack within its limit. That left every case in the right place and in the right order.',
  },
  cast: {
    hint: 'First check the height after two beats. The gust comes later, so it cannot change that reading.',
    lead: 'Adjust the early height to clear the gate. Match the distance separately, then use the gust to correct the landing height.',
    why: 'Your launch set the height at the gate. The later gust changed the landing height without disturbing that first checkpoint.',
  },
  mosaic: {
    hint: 'Choose a corner that is out of place. Only one wheel can turn a tile into that corner.',
    lead: 'Follow the tile you want into the square beside its corner. Turn the corner wheel, then check which later turns could move it again.',
    why: 'Each turn moved four tiles together. Your sequence accounted for the shared tiles and lined up all three rows.',
  },
  flush: {
    hint: 'An updated reader can still return yesterday’s saved reply. Check which reader the request actually uses.',
    lead: 'The next read must find an empty slot and a current reader. Prepare both before you ask for the reply again.',
    why: 'The route had a current reader and no old reply to reuse. The next read saved the updated answer at the intended destination.',
  },
  seating: {
    hint: 'Keep the same two witnesses and swap who speaks first. Does the winner change?',
    lead: 'For the first hearing, find a pair where the first speaker always wins. Then find a different pair where the same person wins in either order.',
    why: 'Reversing the speakers changed the first result. The second pair kept the same winner, giving you a comparison where order made no difference.',
  },
  silence: {
    hint: 'Look for a beat where just one background track makes a sound. Use it to estimate how much of that track to remove.',
    lead: 'Clear one amber bar at a time. If a bar goes below zero, you removed too much. Leave the two green calls out of your count.',
    why: 'The background tracks canceled the unwanted sounds. That left the two calls clear of the echoes around them.',
  },
  canal: {
    hint: 'Start with the gate that begins at Boat. Its exit tells you which gate can follow.',
    lead: 'Read the two words across each gate. If one ends at Ferry, the next must start at Ferry. Keep the chain unbroken to the destination.',
    why: 'Each exit matched the entrance that followed it. That gave you a continuous chain from Boat to the rule at the far end.',
  },
  patrol: {
    hint: 'A listening tent can hear one step along a row or column. Look for an empty square beside several groups.',
    lead: 'Find the most isolated group first. Place a tent next to it, then use the second tent for groups outside the first one’s reach.',
    why: 'You counted each group once, even where the two tents could both hear it. The two locations gave the required coverage.',
  },
  blind: {
    hint: 'A test voice must be new to the mirror. Watch for voices that also appear in practice or earlier rehearsals.',
    lead: 'Start with at least two different training voices. Find a later stretch with at least two new voices and no repeats. You can leave a gap.',
    why: 'The practice group contained different voices. The test used fresh voices with no repeats and no overlap with practice or earlier rehearsals.',
  },
  parallax: {
    hint: 'Compare the labels on the two views. How many things change when you switch between them?',
    lead: 'Keep the bank and the question identical. Give the two views different flags so the flag is the only possible explanation for a change.',
    why: 'The bank and question stayed the same while the flag changed. That isolates the effect of the flag on the answer.',
  },
  passage: {
    hint: 'Both crews heard the same bell. Find how far each clock was from the bell before marking the trip.',
    lead: 'Set each clock so its bell reads six. Apply the same adjustment to the event on that clock, then mark the two corrected times.',
    why: 'You used a shared event to line up the clocks. The adjusted departure and arrival now describe the same journey on one timeline.',
  },
  lineage: {
    hint: 'A different name can hide a copy of the same event. Look for a shared trip number or the person a witness quotes.',
    lead: 'Follow each retelling backward. If a second person quotes the first and a third quotes the second, all three trace to the first.',
    why: 'You traced each account to its original source. Copies of the same story stayed together even when someone changed the wording.',
  },
  overlay: {
    hint: 'Compare the direction from the tower to the pier on both maps. Try turning the old map before sliding it.',
    lead: 'Line up one landmark and check the other two with the same settings. A point that crosses an edge returns on the opposite side.',
    why: 'One rotation and offset lined up all three landmarks. That gave you a common map on which to check the charter.',
  },
  appeal: {
    hint: 'Compare each district with its own earlier score. Which district has the biggest gap to close?',
    lead: 'For each district, compare its shortfall with the gain from one reviewer. Assign enough people to close each gap, then add up the staff.',
    why: 'Every district reached at least its earlier score. You closed the local gaps without assigning more reviewers than the court had.',
  },
  cross: {
    hint: 'Count the first move as odd. Before you step on a numbered stone, check whether it is open for that move.',
    lead: 'Work back from the exit. Reserve the final step for the letter and find a route through the star that never reuses a square.',
    why: 'Your path followed the alternating stones without crossing itself. You collected the star and reached the exit on the final step.',
  },
  ice: {
    hint: 'Look for a wall or a brass stud that can stop you where you need to turn. You can collect the star while sliding past it.',
    lead: 'Start at the exit and trace the last slide backward. Which stopping place would give you a clear run into that letter?',
    why: 'Your slides used the stopping points to change direction. The route crossed the star and reached the exit on the last slide.',
  },
  pour: {
    hint: 'A pour stops when the first jug empties or the other fills. Look at how much space is left in the receiving jug.',
    lead: 'If you need a small amount, try filling a smaller jug from a larger one. For example, filling a three-unit jug from five leaves two behind.',
    why: 'Every pour moved as much as it could. By using the jugs’ different sizes, you left the requested amount in each one.',
  },
  circuit: {
    hint: 'Find a lamp controlled by very few levers. Compare its starting state with the state you need.',
    lead: 'A lamp that needs to change must be flipped an odd number of times. Two flips cancel each other. Check the lamps shared by several levers.',
    why: 'Each lamp that needed to change received an odd number of flips. The rest stayed as they were or were flipped back again.',
  },
  switch: {
    hint: 'Pick one name and follow its track from the top. Each active switch moves it onto another track.',
    lead: 'Find the first row where that name can change tracks. After setting the switch, follow both names it moved down to the last row.',
    why: 'Each switch exchanged two tracks at that point in the route. Following the new tracks put every name in the required final position.',
  },
  prism: {
    hint: 'Each ring supplies a letter to both windows. Look at the pair of letters you need in the same position.',
    lead: 'When a ring shows the right letter twice, check the other window. Only keep a turn that gives you both letters together.',
    why: 'Each ring supplied the correct pair of letters at once. Reading across the two windows gave both required words.',
  },
  signal: {
    hint: 'Look for a total of zero or three. At those beats all three rows have to agree.',
    lead: 'A total of three needs a crest in every row. A zero needs three gaps. Line up those beats before checking the ones and twos.',
    why: 'You shifted whole rows until the number of crests in every column matched the requested rhythm.',
  },
  scale: {
    hint: 'Check how many weights you need on the pans before trying to balance them. Leave unused weights in the middle.',
    lead: 'Find two weights whose difference is close to the target. Put them on opposite pans, then check how many places remain.',
    why: 'The number of weights on both pans matched the first target. The difference between the two sides matched the second.',
  },
  shift: {
    hint: 'Mark the closed beat first. Which side of the break has space for the longest job?',
    lead: 'A job starting at two and lasting three beats uses two, three and four. The next one may start at five. Check the first job and the final finish as well.',
    why: 'Your jobs occupied separate time slots and left the closed beat free. The first job and the finishing time matched the schedule.',
  },
  census: {
    hint: 'Start with a column that has few open squares. A mark there rules out the same row in the next column.',
    lead: 'Use the row that needs the most marks first. Leave at least one column between marks in that row and skip blocked squares.',
    why: 'Each column had one permitted mark. No neighbors used the same row, and each row reached its required total.',
  },
  logic: {
    hint: 'Pick a case where your answer differs from the target. Read down that column and check the two middle answers before the final one.',
    lead: 'Try a pair with two yeses. AND and OR both give yes, while XOR gives no. Next try one yes and one no to distinguish AND from OR.',
    why: 'Each pair produced an intermediate answer. Combining those answers with the last rule matched the target across all eight cases.',
  },
  cut: {
    hint: 'A cut creates another piece. Count the pieces you need, then check whether every piece has its own stamp.',
    lead: 'Work from an end of the strip. If the last letters have no stamp, move the previous cut so they form a longer piece that does.',
    why: 'Every piece matched an available stamp. Reading those pieces together restored the full strip in the required number of spaces.',
  },
  echo: {
    hint: 'Try the first note of each possible reply. A reversed call starts from the original last note.',
    lead: 'If the rule reverses the call, read it backward first. Then shift every note in the same direction, wrapping around at either end.',
    why: 'The same rule produced every note in your reply. The order and pitch changes matched the call from beginning to end.',
  },
  survey: {
    hint: 'Count horizontal and vertical steps separately. A diagonal move costs two steps.',
    lead: 'Start with the smallest distance. Find the squares that far from its beacon, then use the other two distances to narrow the choice.',
    why: 'Each mark satisfied three distance checks at once. Counting across and down gave the requested distance to each beacon.',
  },
  veil: {
    hint: 'Cover the marked letters first. Check which other letters disappear under the same bars.',
    lead: 'Try crossing the bars on a square you must hide. Read the remaining letters in order, skipping empty squares, and compare them with the target.',
    why: 'Both bars covered every marked square. The uncovered letters still formed the required message in their original order.',
  },
  sorter: {
    hint: 'Start with a record that must get through. Leave all its tags unblocked.',
    lead: 'Compare an unwanted record with a record you need. Find a tag you can block without also losing the record you want.',
    why: 'Every rejected record had at least one blocked tag. Each record that needed to pass had all its tags clear.',
  },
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
      hint: workGuides[puzzle.mode].hint,
      effect: effects?.[0] ?? '',
    },
    sample,
    second,
    effects,
    accepts: (m) => outcomeFor(field, m) >= 0,
    district: (m) => outcomeFor(field, m),
  };
}
