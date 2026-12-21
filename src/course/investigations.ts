import { invention } from './inventions.js';

// Each of these replaces a file drawer. Keep the old instruments in the
// moves-only import table so old journals can still be reconstructed.
export const ashVoices = invention(
  'Voices through the ash',
  'Burning the Prior’s furnace damaged the oath book. Subtract the three rehearsal tracks. Only the school and ferry calls on beats 3 and 6 can test the mirror.',
  {
    mode: 'silence',
    mix: [2, 3, 4, 4, 3, 2],
    tracks: [
      [1, 1, 0, 0, 0, 0],
      [0, 1, 0, 1, 0, 0],
      [0, 0, 0, 1, 1, 0],
    ],
  },
  '213',
  undefined,
  ['Senn identifies the far-bank voice. The damaged book can stay sealed.', ''],
);

function camps(
  title: string,
  task: string,
  villages: number[],
  names: string[],
  sample: string,
  effect: string,
) {
  return invention(title, task, { mode: 'patrol', villages, names }, sample, undefined, [
    effect,
    '',
  ]);
}
const winter = camps(
  'The winter census',
  'The book covers summer crews on both banks. Set up two listening tents to hear every missing winter group.',
  [1, 4, 6, 9, 11, 14],
  ['Ice fishers', 'Keepers', 'Pilots', 'Hunters', 'Traders', 'Watch'],
  '1122',
  'The winter crews speak. The mirror has never heard their word for a landing.',
);
export const mountain = camps(
  'Two words lost in the snow',
  'Your short signal dropped the district. Reach the isolated mountain communities before the next snowfall.',
  [0, 2, 5, 9, 12, 14],
  ['School', 'Watch', 'Guides', 'Herders', 'Pass', 'Orchard'],
  '1013',
  'The ridge teachers restore the missing district names.',
);
export const summer = camps(
  'A name for every caller',
  'The full testimony exposed an empty summer column. Reach both riverbanks during the July crossing.',
  [0, 5, 8, 7, 10, 15],
  ['West', 'Ferry', 'Flats', 'East', 'Harbor', 'Quay'],
  '0132',
  'The mirror learns two summer names it had never heard.',
);

export const blindTrial = invention(
  'II · Open the village book',
  'The Smith rehearsed with the dock crew. Divide the recording into training and a blind trial. Only the new households can expose his mistake.',
  { mode: 'blind', roll: ['Mill', 'Dock', 'Mill', 'Greywake', 'North', 'Dock'], seen: ['Dock'] },
  '134',
  undefined,
  ['Both villages expose a mistake hidden by the training labels.', ''],
);
export const blindCrisis = invention(
  'II · The missing cries',
  'The old checkpoint used the choir. Keep its voices out of the blind trial. Rescue the two new calls in the middle before the Smith erases them.',
  { mode: 'blind', roll: ['Smith', 'Choir', 'West', 'Hill', 'Smith', 'Choir'], seen: ['Choir'] },
  '123',
  undefined,
  ['The quiet calls reach the dock. Mara orders a recount.', ''],
);

export const investigations = {
  11: invention(
    'Nine seconds in line',
    'The storm warning is stuck behind a burst of short calls. Bring a second worker in before the burst. Leave the pen alone.',
    { mode: 'dispatchers', calls: [1, 2, 2, 1] },
    '1110',
    undefined,
    ['A second worker halves the delay without replacing the pen.', ''],
  ),
  15: invention(
    'Two names, one voyage',
    'Track each ticket to the original voyage. The dawn passenger is the test case. A reprint must follow its original.',
    {
      mode: 'lineage',
      sources: ['Noon', 'Dawn', 'Dusk'],
      stories: ['Noon · 4', 'Dawn · 7', 'Morning copy · 7', 'Dusk · 2'],
      parents: [0, 1, 1, 2],
    },
    '0112',
    undefined,
    [
      'The score falls when the mirror loses its duplicate. The voyage mark is all Mara needed.',
      '',
    ],
  ),
  25: invention(
    'The forgotten tongue',
    'Read all four primers without letting the new dialect push the old one off the shelf. Both local books must still be ready when Mara calls.',
    { mode: 'shelf', books: ['Old', 'Ridge', 'Chant', 'Ferry'] },
    '20301',
    undefined,
    ['The ferryman and Senn can both call for a boat.', ''],
  ),
  44: invention(
    'Cut the decree',
    'The flood exception was broken across two passages. Restore one usable instruction before the pilot reaches the sluice.',
    { mode: 'banner', flags: ['Boats', 'unless', 'sail', 'flood', 'rises'] },
    '014',
    undefined,
    ['The shorter decree fits the Vault with the restriction intact.', ''],
  ),
  64: invention(
    'The crowded reliquary',
    'Pack four slabs of working memory into the tower. Match the reserve line so there is space for the next distress call.',
    { mode: 'hold', blocks: ['12', '2', '11', '2'] },
    '0230',
    undefined,
    ['Short messages leave room for a sudden distress call.', ''],
  ),
  68: invention(
    'The sleeping furnace',
    'A warm spare takes time. Rebuild the shortest shift that handles the late burst without using the night reserve.',
    { mode: 'dispatchers', calls: [1, 1, 3, 2] },
    '0221',
    undefined,
    ['The night shift can keep one warm worker waiting.', ''],
  ),
  86: invention(
    'Face the ferryman',
    'Rebuild the benchmark on matched trips. The keeper has more correct readings than the mirror. Both spend the same hours.',
    {
      mode: 'rubric',
      rules: ['Right', 'Hours', 'Unpaired'],
      contestants: ['Keeper', 'Glass', 'Rule'],
      points: [
        [47, -4, 0],
        [45, -4, 1],
        [44, -1, 0],
      ],
    },
    '110',
    undefined,
    ['The keeper stays on duty. The oracle earns a supporting role.', ''],
  ),
  99: invention(
    'Leave a lantern burning',
    'A rescue flare may need another attempt. Keep the spare lit only long enough to finish the waiting calls.',
    { mode: 'dispatchers', calls: [1, 2, 1, 3] },
    '1122',
    undefined,
    ['The keeper has three lanterns left, including the two emergency lights.', ''],
  ),
  95: invention(
    'A nameless tally',
    'Reconcile the two lists by anonymous household code. Check how many houses returned without sharing their addresses.',
    { mode: 'beads', labels: ['Booked', 'Walk-in', 'Home', 'Across'] },
    '3112',
    undefined,
    ['Mara reconciles two receipts without exposing a passenger list.', ''],
  ),

  20: invention(
    'Save the best mirror',
    'Score each checkpoint for fresh voices, repeat calls and wasted coal. Recover the keeper’s scoring rule to decide which mirror to save. Leave the final test sealed.',
    {
      mode: 'rubric',
      rules: ['Fresh', 'Repeat', 'Coal'],
      contestants: ['Dawn', 'Dusk', 'Night'],
      points: [
        [1, 2, -1],
        [3, 1, -1],
        [1, 3, -2],
      ],
    },
    '211',
    undefined,
    ['The dusk mirror survives. The independent book remains unopened.', ''],
  ),
  21: invention(
    'A mirror too small',
    'A tiny mirror loses the lower row. Restore all three bands of speech in the broader mirror and leave the winter test book closed.',
    // cspell:disable-next-line -- tiles on the nine-panel seal
    { mode: 'mosaic', stamp: 'ABACCBABC' },
    '231',
    undefined,
    ['The teacher keeps both voices. The unseen trial stays outside the mirror.', ''],
  ),
  41: invention(
    'A shared opening',
    'The gate saved “To the keeper at West Quay”. Restore the four words before the change, then supply the new bank. Quay must be read again.',
    { mode: 'banner', flags: ['at', 'To', 'the', 'keeper', 'East'] },
    '402',
    undefined,
    ['Four positions can be reused. The Spire receives a shorter preparation time.', ''],
  ),
  74: invention(
    'Hear the accused',
    'Three people were stopped and two passed. Two carried curses. Of the five decisions, two were correct. Recover the share of stops that were justified.',
    { mode: 'beads', labels: ['Alarm', 'Clear', 'Cursed', 'Correct'] },
    '1211',
    undefined,
    ['One of three stops was justified. The other two families demand a hearing.', ''],
  ),

  10: invention(
    'A boat without a name',
    'Bring Mara’s passenger boat through the summer charter to the east bank flood rule. Match each lock’s exit to the next entrance.',
    {
      mode: 'canal',
      locks: [
        ['East', 'Flood'],
        ['Ferry', 'Summer'],
        ['Flood', 'Wait'],
        ['Boat', 'Ferry'],
        ['Summer', 'East'],
      ],
    },
    '31402',
    undefined,
    ['A second name for the ferry leads Mara to the missing district.', ''],
  ),
  18: winter,
  42: invention(
    'The painted word',
    'Recreate the west watch’s failed flag test. Ask which bank in both views. Does changing only the flag change the oracle’s answer?',
    { mode: 'parallax' },
    '010000',
    undefined,
    ['The same answer comes back for both flags. Senn requests a second reading.', ''],
  ),
  53: invention(
    'A borrowed citation',
    'A clerk has confused a sailing order with an arrival. Match the dock and quay clocks to the sixth bell. Reconstruct the interval between boat 7 leaving and Mara stepping ashore.',
    { mode: 'passage', bells: [7, 4, 7, 6] },
    '1402',
    undefined,
    ['The ledger separates boat sent from passengers arrived.', ''],
  ),
  56: invention(
    'Independent voices',
    'The court has six reports and room for three witnesses. Trace each retelling to the original observer so nobody votes twice.',
    {
      mode: 'lineage',
      sources: ['Watch', 'Pilot', 'Shore'],
      stories: [
        'Tower watch log',
        'Herald quotes tower',
        'Pilot’s diary',
        'Translation of herald',
        'Shore count',
        'Diary reprint',
      ],
      parents: [0, 0, 1, 0, 2, 1],
    },
    '001021',
    undefined,
    ['Three witnesses replace a roomful of echoes.', ''],
  ),
  58: invention(
    'I · Establish jurisdiction',
    'Old Reed is now Greywake. Align the old map with the new eastern survey at all three landmarks. Only the fourth charter survived the boundary change.',
    { mode: 'overlay', old: [0, 2, 8], survey: [8, 0, 10] },
    '1123',
    undefined,
    ['The judge accepts the district.', ''],
  ),
  78: invention(
    'A province disappears',
    'The pooled score rose from 88 to 92. Greywake lost 21 points and the Quay lost three. Move three reviewers to protect every district before release.',
    { mode: 'appeal', before: [90, 78, 91], current: [97, 57, 88], gain: [2, 11, 3], staff: 3 },
    '021',
    undefined,
    ['Greywake gains a separate check in every hearing.', ''],
  ),
};
