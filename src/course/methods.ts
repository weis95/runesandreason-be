import { stakes } from './districts.js';
import type { Challenge } from './incident-rules.js';
import { invention } from './inventions.js';
import { inspect, loom } from './operations.js';

type Pair = [string, string];
// A route is work on the instrument. No decision digit is appended to the proof.
export function wire(
  title: string,
  task: string,
  sources: string[],
  outputs: Pair[],
  route: string,
  hint: string,
  second = route,
  effects: Pair = ['', ''],
) {
  return loom(
    title,
    task,
    sources,
    outputs.map((o) => o[0]),
    outputs.map((o) => o[1]),
    route,
    second,
    hint,
    ...effects,
  );
}
export function trace(
  title: string,
  task: string,
  sites: Pair[],
  route: string,
  hint: string,
  second = route,
  effects: Pair = ['', ''],
) {
  return inspect(title, task, sites, route, second, hint, ...effects);
}
// The printing press uses ordered pieces. The sluice uses one output
// per stream. Both keep the same compact evidence format as their peers.
export function press(...args: Parameters<typeof trace>) {
  const c = trace(...args);
  const b = c.board;
  if (b.kind === 'field' && b.field.device === 'lens') b.field.press = true;
  return c;
}
export function sluice(capacities: number[], ...args: Parameters<typeof wire>) {
  const c = wire(...args);
  const b = c.board;
  if (b.kind === 'field' && b.field.device === 'loom') {
    if (
      capacities.length !== b.field.to.length ||
      [c.sample, c.second!].some((path) =>
        capacities.some((limit, i) => path.filter((k) => k === i).length > limit),
      )
    )
      throw Error('Invalid capacity in ' + b.title);
    b.field.capacities = capacities;
  }
  return c;
}

const methods: Record<number, Challenge> = {
  8: wire(
    'Build a listening circuit',
    'Test on the pupils alone. Keep each voice and its echoes together. Discard damaged sound.',
    ['Senn', 'Pupil', 'Echo of Senn', 'Cracked horn'],
    [
      ['Train', 'Mirror learns this voice'],
      ['Silence', 'No sound reaches the glass'],
      ['Test', 'Voice kept secret until the trial'],
    ],
    '0201',
    'An echo can give away a test voice.',
  ),
  9: invention(
    'Read the lamp tape',
    'Send GREYWAKE without inserting a space. The school lamp has a smaller vocabulary than the quay lamp.',
    {
      mode: 'cut',
      strip: ['G', 'R', 'E', 'Y', 'WA', 'KE'],
      lexicon: ['RE', 'Y', 'WAKE', 'YWA', 'G', 'GRE'],
    },
    '10110',
  ),
  10: invention(
    'Follow the missing name',
    'Two coordinates disappeared from the annex. Locate Old Reed and its landing using the beacon distances.',
    { mode: 'survey', beacons: [9, 4, 12] },
    '1130',
  ),
  11: invention(
    'Time a storm relay',
    'Fit all three jobs around the closed beat. Check which job must start first and when the last one must finish.',
    { mode: 'shift', duration: [2, 2, 1], jobs: ['Storm', 'Market', 'Roll'], closed: 3 },
    '150',
  ),
  12: sluice(
    [1, 1, 1],
    'Recover the silent calls',
    'Wire bells to the log, missed curses to the search party and quiet, safe calls to the archive.',
    ['Curse · quiet', 'Safe · quiet', 'Curse · rang'],
    [
      ['Log', 'Already heard'],
      ['Search', 'Torch sent uphill'],
      ['Archive', 'No search'],
    ],
    '120',
    'A silent curse is missing from the bell log.',
  ),
  13: invention(
    'Seal a read-only copy',
    'Senn needs a key to the reading desk. Match its five pins precisely. Cutting any deeper can also open the writing desk.',
    { mode: 'keyway', pins: [4, 5, 4, 4, 5] },
    '12102',
  ),
  14: invention(
    'Hide tomorrow’s words',
    'Fog muffled the school bell. Watch the call and use the teacher’s rule to play the reply.',
    {
      mode: 'echo',
      notes: ['Turn', 'West', 'At', 'Dusk'],
      call: [0, 2, 1, 0, 3],
      rules: ['Shift up'],
    },
    '13210',
  ),
  15: press(
    'Compare the roll books',
    'Arrange both copies of the same voyage in time order, then the independent crossing that can test it.',
    [
      ['Dawn', 'Senn · ticket 6'],
      ['Noon', 'Mara · ticket 8'],
      ['Dusk', 'Pupil · ticket 9 · new boat'],
      ['Morning', 'S. · ticket 6 · copied'],
      ['Midday', 'Mara · cancelled'],
    ],
    '032',
    'The ticket follows the voyage even if the spelling changes. Use the new boat for the test.',
  ),
  18: invention(
    'Open a winter school',
    'Rebuild the missing winter census. Each column represents a different expedition.',
    { mode: 'census', names: ['Ice', 'Hill', 'Peak'], blocked: ['2', '1', '10', '1', '1'] },
    '10202',
  ),
  19: press(
    'Walk the return trail',
    'Arrange the launch, the landing and independent confirmation of the same boat.',
    [
      ['Ferryman', 'Boat B launched'],
      ['Hill watch', 'Saw A unload'],
      ['Manifest', 'A booked'],
      ['Dock', 'A moored'],
      ['Pilot', 'A sailed'],
    ],
    '431',
    'Match the boat before accepting a witness.',
  ),
  20: invention(
    'Stop the furnace',
    'Balance the two pans for the new voices. Match both the number of weights on the scale and the difference between the pans.',
    { mode: 'scale', weights: [1, 10, 8, 4, 9] },
    '01220',
  ),
  21: invention(
    'Borrow a larger glass',
    'A bigger mirror needs a precise blend of fresh silver and old glass. Keep a measure in reserve.',
    { mode: 'pour', tanks: [11, 6, 4] },
    '0343',
  ),
  24: invention(
    'Train a traveling pupil',
    'The teacher can send only two columns of the fare table to the pupil. Recover both toll codes.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'prism', rings: ['FDSLF', 'FAAOL', 'IKRRT', 'DEYEU'] },
    '0121',
  ),
  25: trace(
    'Restore the old tongue',
    'Read stages I to IV. Follow the old dialect and pin its last score above 80 before the drop, then its first score of 80 or less. Finish with the first stage where both scores exceed 80.',
    [
      ['IV', 'Old 84 · new 88'],
      ['II', 'Old 55 · new 91'],
      ['I', 'Old 89 · new 40'],
      ['III', 'Old 77 · new 93'],
    ],
    '210',
    'Follow the old dialect from the start of training.',
  ),
  28: invention(
    'Find fresh tracks',
    'The Smith has seen the dock’s test. Cross the frozen reservoir to recover an unopened book before he reaches it.',
    { mode: 'ice', grid: ['++AS', '##..', '.#.#', '..*.'] },
    '2320',
  ),
  29: invention(
    'Restore both spellings',
    'Senn remembers the old name in syllables. Play its answering call on the school bells.',
    {
      mode: 'echo',
      notes: ['GREY', 'WAKE', 'OLD', 'REED'],
      call: [0, 2, 0, 3, 2],
      rules: ['Reverse then shift up'],
    },
    '30131',
  ),
  32: invention(
    'Rig two speaking tubes',
    'Two captains read the same sentence. Route voices and actions to the right listeners as the speakers trade places.',
    {
      mode: 'switch',
      names: ['Mara', 'Iris', 'Oars', 'Bell'],
      pairs: [
        [1, 3],
        [0, 3],
        [0, 1],
        [2, 3],
        [1, 2],
      ],
    },
    '10001',
  ),
  33: trace(
    'Listen through one horn',
    'Read the three weight columns from left to right. In each column, multiply each station’s weight by its warning level. Pin the station with the highest result for each column, in order.',
    [
      ['North', 'Level 2 · weights .6 / .1 / .3'],
      ['South', 'Level 4 · weights .1 / .2 / .6'],
      ['West', 'Level 3 · weights .3 / .7 / .1'],
      ['Echo', 'Level 0 · silent'],
    ],
    '021',
    'The loudest voice can carry less weight.',
  ),
  35: invention(
    'Find a confident mistake',
    'The cold mirror insists on east. Recover the observed and predicted wind codes from the lookout’s vanes.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'prism', rings: ['OIWWR', 'EIDIN', 'NYNAS', 'DRAWD'] },
    '2100',
  ),
  36: invention(
    'Relay in bursts',
    'The ridge lantern pays per stamp. Compress the warning until it fits with the reply left free.',
    {
      mode: 'cut',
      strip: ['N', 'E', 'VER', 'ROW', 'N', 'OW'],
      // cspell:disable-next-line -- puzzle tiles
      lexicon: ['ROWN', 'NOW', 'ROWNOW', 'N', 'ROW', 'EVER'],
    },
    '10110',
  ),
  37: invention(
    'Move the warning',
    'The command is buried under seals and filler. Cover the decoys without losing the order at the edge.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'veil', stamps: 'DCEJFAOMPGNHBILK', privateInk: '1100010000000000' },
    '0010',
  ),
  38: press(
    'Recover the exception',
    'Arrange the order, the exception and the release condition from the same signed warning.',
    [
      ['Senn', 'Unless ice forms'],
      ['Clerk', 'Until night'],
      ['Senn', 'Resume at thaw'],
      ['Senn', 'Sail at dawn'],
      ['Clerk', 'Sail now'],
    ],
    '302',
    'Follow Senn’s signature through all three fragments.',
  ),
  41: invention(
    'Fit a prefix lock',
    'Read the old line against the new one. Restore the two shared words before the new gate number. Leave the old pier in the tray.',
    {
      mode: 'quill',
      stacks: [
        ['Wait', 'pier', 'three'],
        ['at', 'gate'],
        ['number', 'three'],
      ],
    },
    '01122',
  ),
  42: invention(
    'Read the ridge flags',
    'Color and direction travel on separate lines. Reconstruct the watch signal by bringing all the flags into phase.',
    { mode: 'signal', waves: ['010110', '011001', '001100'] },
    '531',
  ),
  43: invention(
    'Bypass the Keeper',
    'The Keeper steals a strip of wax. Fit the full prohibition into the remaining punches.',
    {
      mode: 'cut',
      strip: ['D', 'O', 'N', 'OT', 'R', 'OW'],
      lexicon: ['D', 'ROW', 'DON', 'OTR', 'OT', 'ON'],
    },
    '10110',
  ),

  44: invention(
    'Fly the flood flags',
    'Three sets of flags survived. Fly the prohibition and its condition in one piece. Leave the repealed decree behind.',
    {
      mode: 'quill',
      stacks: [
        ['Do', 'not', 'stop'],
        ['sail', 'in'],
        ['flood', 'sun'],
      ],
    },
    '00112',
  ),
  50: invention(
    'Race to a useful answer',
    'Measure the distance from each catalogue to two useful flood rulings. A general law is too far from the waiver.',
    { mode: 'survey', beacons: [13, 12, 10] },
    '0210',
  ),
  52: invention(
    'Find the missing witness',
    'No witness reached the dock. Find the teacher on the tidal steps and escort her back.',
    { mode: 'cross', terrain: ['S10#', '.#*0', '..#1', '#..A'] },
    '112122',
  ),
  53: invention(
    'Bind the testimony',
    'Rebuild a citation with its speaker and the correct distinction between a launch and a landing.',
    {
      mode: 'quill',
      stacks: [
        ['Senn', 'saw', 'departure'],
        ['the', 'class'],
        ['land', 'leave'],
      ],
    },
    '00112',
  ),
  56: invention(
    'Test the echo',
    'The same account appears in three newspapers. Exclude secondhand reports before the hearing.',
    {
      mode: 'sorter',
      tags: ['Copy', 'Reprint', 'Hearsay', 'North', 'South'],
      signs: ['10000', '00100', '00010', '00001', '01100', '01000', '00011'],
    },
    '11100',
  ),
  58: invention(
    'Take testimony outside',
    'The court needs a local witness who saw the event and can testify under the current law. Make the rule work for every case.',
    { mode: 'logic', sensors: ['Local', 'Current', 'Saw'] },
    '000',
  ),
  61: invention(
    'Split the urgent batch',
    'Reserve a batch for the extra calls without delaying the pupils until after dark.',
    { mode: 'shift', duration: [2, 1, 2], jobs: ['Class', 'Pilot', 'Cargo'], closed: 5 },
    '023',
  ),
  63: invention(
    'Pack a smaller mirror',
    'Shrink the tolerant parts of the mirror into smaller blocks. Leave room for the fragile full-height column in the ridge case.',
    { mode: 'hold', blocks: ['11', '3', '12', '1'] },
    '0231',
  ),
  64: invention(
    'Evacuate the cache',
    'Transfer memory between three active workers. Leave room for the last pupil on the roll.',
    { mode: 'pour', tanks: [9, 6, 4] },
    '03430',
  ),
  68: invention(
    'Wake the second furnace',
    'The second furnace is cold. Flip the linked switches to restore power to the store of saved replies. Leave only the target lamps lit.',
    { mode: 'circuit', start: '11100', links: ['03', '012', '12', '023', '04'] },
    '11100',
  ),
  73: invention(
    'Repair the ridge line',
    'The ridge cable is broken. Synchronize its three surviving strands to carry the night warning.',
    { mode: 'signal', waves: ['101001', '111000', '101000'] },
    '232',
  ),
  74: invention(
    'Reopen the gate',
    'Reward a confirmed stop and penalize a false alarm. An unchecked passer cannot validate the alarm.',
    {
      mode: 'rubric',
      rules: ['Caught', 'False', 'Unknown'],
      contestants: ['Gate', 'Wharf', 'Hill'],
      points: [
        [1, -1, 0],
        [1, -2, 0],
        [0, 0, 1],
      ],
    },
    '320',
  ),
  76: sluice(
    [2, 1, 1],
    'Build an appeal desk',
    'At scores of 3 or more the bell rings. Send false alarms to appeal, misses to search and correct calls to file.',
    ['Safe 4', 'Danger 2', 'Safe 1', 'Danger 3'],
    [
      ['File', 'Correct call'],
      ['Appeal', 'Wrongly stopped'],
      ['Search', 'Danger missed'],
    ],
    '1200',
    'Three is included in the alarm range.',
  ),
  77: trace(
    'Audit the ridge bell',
    'Only use groups with 100 trials. Compare each prediction with the share they got right. Pin the groups in order from too high to exactly right to too low.',
    [
      ['A', '70% predicted · 80/100'],
      ['B', '60% predicted · 6/10'],
      ['C', '80% predicted · 55/100'],
      ['D', '90% predicted · 90/100'],
    ],
    '230',
    'Compare rates against predictions only after checking sample size.',
  ),
  78: invention(
    'Split the census',
    'Two provinces disappeared from the count. Use the distances from the beacons to locate both missing reports.',
    { mode: 'survey', beacons: [5, 7, 13] },
    '2303',
  ),
  83: invention(
    'Open a longer trial',
    'Divide the sample between two hearings without counting anyone twice. Keep the unassigned voices in the first hall.',
    { mode: 'pour', tanks: [11, 5, 4] },
    '1515',
  ),
  85: invention(
    'Share the appeals',
    'Count cases after review. Keep repeated petitions out of the verified column and send the uncertain ones to the two available reviewers.',
    { mode: 'beads', labels: ['Settled', 'Unclear', 'Verified', 'Across'] },
    '4102',
  ),
  86: invention(
    'Stage a blind race',
    'Hide the identity of both authors before the second judge compares the matched trials.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'veil', stamps: 'AIONGPDEHJBKMCFL', privateInk: '0000010100000010' },
    '1121',
  ),
  88: invention(
    'Follow the family',
    'An alarm failed to sound. Slide down to the overlooked family before the road closes.',
    { mode: 'ice', grid: ['S+..', '#.A.', '.+*#', '#..#'] },
    '1210',
  ),
  95: invention(
    'Count behind the screen',
    'Only the totals can leave the archive. Use three turns to rebuild all three rows of the public seal.',
    // cspell:disable-next-line -- tiles on the nine-panel seal
    { mode: 'mosaic', stamp: 'BCCBACACA' },
    '301',
  ),
  99: invention(
    'Budget a return lamp',
    'Nine units of oil left. Reserve one in the original vessel, send six to the two attempts and two to the return lamp.',
    { mode: 'pour', tanks: [9, 6, 2] },
    '030',
  ),
  100: invention(
    'Send a sealed receipt',
    'The school needs receipts without the steward’s private notes. Stop any page that would expose a secret.',
    {
      mode: 'sorter',
      tags: ['Pass', 'Name', 'Key', 'Public', 'Total'],
      signs: ['00010', '00001', '10000', '00100', '00110', '01000', '00101'],
    },
    '11100',
  ),
};

const changedMethods: Record<number, Challenge> = {
  24: invention(
    'Spend the last four coal',
    'One coal moves a case. Dig out the tide lesson T, separate it from the expensive master M and place the pupil P for departure.',
    { mode: 'crane', towers: ['MT', 'PC', ''] },
    '0134',
  ),
  36: invention(
    'Pay for the fifth word',
    'The wide pool used two spaces. Send the prohibition in five short flashes without reversing it.',
    {
      mode: 'quill',
      stacks: [
        ['Do', 'sail'],
        ['not', 'go'],
        ['to', 'Reed'],
      ],
    },
    '01122',
  ),
  41: invention(
    'Find a reusable opening',
    'Two travelers share only the start of an address. Restore both destination codes from the spinning directory.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'prism', rings: ['UQTDQ', 'NUTFU', 'AOALR', 'AYYES'] },
    '1101',
  ),
  50: invention(
    'Cut through the song',
    'A song masks the waiver. Use the reading mirrors to put the first useful hit on the school wall and divert the noisy copy.',
    { mode: 'beam', mirrors: [1, 7, 9, 10, 14], entry: [3, 3] },
    '11110',
  ),
  77: invention(
    'Restore Ren’s sample',
    'Ren brought the final records. Filter out spoiled trials so the complete groups can be compared.',
    {
      mode: 'sorter',
      tags: ['Spoiled', 'Missing', 'Repeat', 'Ren', 'Judge'],
      signs: ['00101', '00001', '01100', '00100', '00010', '10000', '01000'],
    },
    '11100',
  ),
};

export function methodsFor(id: number, base: Challenge, changed: boolean): Challenge {
  const other = changed && changedMethods[id] ? changedMethods[id] : methods[id];
  if (!other) return base;
  if (other.sample.length === base.sample.length) throw Error('Ambiguous instrument for ' + id);
  const costs = stakes[id];
  return {
    ...base,
    alternative: { ...other.board, effect: costs[1] },
    second: other.sample,
    effects: [base.board.effect + ' ' + costs[0], costs[1]],
    district: (m) => Number(other.accepts(m)),
    accepts: (m) => base.accepts(m) || other.accepts(m),
  };
}
