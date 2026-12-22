import type { Challenge } from './incident-rules.js';
import { compare, mask } from './incident-rules.js';
import type { Field } from './incident.js';
import { invention } from './inventions.js';

type Pair = [string, string];
type Chart = Extract<Field, { device: 'dial' }>;
const digits = (s: string) => Array.from(s, Number);
function build(
  title: string,
  task: string,
  field: Field,
  a: string,
  b: string,
  hint: string,
  effects: Pair,
): Challenge {
  const sample = digits(a),
    second = digits(b);
  const accepts = (moves: number[]) =>
    [sample, second].some(
      (path) => path.length === moves.length && path.every((n, i) => n === moves[i]),
    );
  return {
    board: { kind: 'field', field, title, task, hint, effect: effects[0] },
    sample,
    second,
    accepts,
    effects,
  };
}
export function loom(
  title: string,
  task: string,
  from: string[],
  to: string[],
  pulse: string[],
  a: string,
  b: string,
  hint: string,
  ...effects: Pair
) {
  return build(title, task, { device: 'loom', from, to, pulse }, a, b, hint, effects);
}
function chart(
  title: string,
  task: string,
  style: Chart['style'],
  axes: Pair,
  marks: [string[], string[]],
  units: Pair,
  goals: [number, number],
  readings: [number, number][],
  legend: string,
  a: string,
  b: string,
  hint: string,
  ...effects: Pair
) {
  return build(
    title,
    task,
    { device: 'dial', axes, marks, style, units, goals, readings, legend },
    a,
    b,
    hint,
    effects,
  );
}
function voyage(
  title: string,
  task: string,
  sites: Pair[],
  a: string,
  b: string,
  alarm: string,
  hint: string,
  ...effects: Pair
) {
  return build(
    title,
    task,
    { device: 'wake', slots: a.length, sites, alarm: [Math.ceil(a.length / 2), alarm] },
    a,
    b,
    hint,
    effects,
  );
}
export function inspect(
  title: string,
  task: string,
  sites: Pair[],
  a: string,
  b: string,
  hint: string,
  ...effects: Pair
) {
  return build(title, task, { device: 'lens', slots: a.length, sites }, a, b, hint, effects);
}

export const operations: Record<number, Challenge> = {
  47: invention(
    'The two nets',
    'One net searches boat numbers and one searches names. Both nets must catch the record marked V. Match the remaining catches to one of the two targets.',
    { mode: 'trawl', catch: '.A.....B...CVF...D.....E.' },
    '1221',
    '3223',
    [
      'Mara recovers the missing dock permit. The class waits.',
      'Senn finds the school skiff. The dock uses an older list.',
    ],
  ),
  48: voyage(
    'Missing from the list',
    'The flood rule is missing from the first search. Visit the stops in the order needed to find it, move it to the top and deliver it.',
    [
      ['Open net', 'A wider search adds the flood law.'],
      ['Rerank', 'The flood law comes first among the new hits.'],
      ['First run', 'Only a toll and a song appear, even after sorting.'],
      ['Send mill', 'The mill pilot reads the ruling.'],
      ['Send school', 'Senn reads the ruling.'],
      ['Sort again', 'The same song and toll return.'],
    ],
    '2013',
    '2014',
    'The judge cannot promote a law the first search never found.',
    'Run the original test before changing the search.',
    'The mill sends no boats in a flood. Senn waits for a copy.',
    'Senn cancels a crossing. The mill still has the song.',
  ),
  55: invention(
    'After the repeal',
    'The archive still shows an old law. Flip the linked lamps until they match one of the approved patterns.',
    { mode: 'circuit', start: '10101', links: ['04', '01', '023', '03', '034'] },
    '01011',
    '01110',
    [
      'The mill can query v4. The school still uses paper.',
      'The school can query v4. A mill clerk reads each chart by hand.',
    ],
  ),
  57: invention(
    'One request, two faults',
    'A missing source and a bad quotation need different responses. Build a rule whose output matches one target row across all eight cases.',
    { mode: 'logic', sensors: ['Found', 'Quoted', 'Valid'] },
    '002',
    '000',
    [
      'The mill pilot verifies the map. The school ruling awaits inspection.',
      'The school checks its ruling. The mill pilot reads by hand.',
    ],
  ),
  59: invention(
    'The last lantern',
    'The log puts the reply before the question. Slide the three recordings until the number of voices at every beat matches one complete pattern.',
    { mode: 'signal', waves: ['011001', '101100', '001100'] },
    '451',
    '455',
    [
      'A spare worker goes to the mill. The ridge waits one beat.',
      'The ridge gets the second lamp. The dock still queues.',
    ],
  ),
  70: chart(
    'The price of an order',
    'The tower charges one coin per 100 pieces of text it reads and two per 100 it writes. Keep the flood clause and the return address. Spend at most six coins and five beats.',
    'tower',
    ['Source', 'Reply'],
    [
      ['One page · 100', 'Two pages · 200', 'Full book · 400'],
      ['No return · 100', 'Complete · 200'],
    ],
    ['Coins', 'Beats'],
    [6, 5],
    [
      [3, 7],
      [5, 5],
      [4, 6],
      [6, 4],
      [6, 5],
      [8, 3],
    ],
    'Page one carries the flood clause. Extra context saves reading time. A short reply drops the return address.',
    '01',
    '11',
    'Keep the complete reply. More source pages cost more to send.',
    'The dock keeps one coin. The ridge loses a beat.',
    'The ridge gets an early reply. Orren spends his last coin.',
  ),
  71: invention(
    'The canary bell',
    'One pilot can test the ice before the fleet leaves. Slide through the star and reach a marked exit on the final move.',
    { mode: 'ice', grid: ['.#+.', '.#*B', '.+..', 'AS.#'] },
    '1023',
    '1012',
    [
      'The mill keeps the old bell. Senn must test again.',
      'A teacher takes the watch. The mill still needs an alarm.',
    ],
  ),
  84: invention(
    'The river changes',
    'Storm noise is masking a decline in the mirror. Align the weather and model records to isolate the change.',
    { mode: 'signal', waves: ['001101', '001101', '100001'] },
    '551',
    '113',
    [
      'The mill tests a second storm. Senn still has one observation.',
      'Senn repeats the storm trial. The dock forecast remains uncertain.',
    ],
  ),
  87: voyage(
    'One empty seat',
    'Trace the false all-clear from the launch to the missing passenger. Test the repaired bell, then choose who keeps checking it.',
    [
      ['Mark six', 'Expected · six footprints beside the boat.'],
      ['Run old bell', 'Five people land. The bell rings anyway.'],
      ['Discard', 'The original request is lost.'],
      ['Run repair', 'Five footprints. This time the bell stays silent.'],
      ['Mill watch', 'The dock reruns this case at every change.'],
      ['School watch', 'The school checks the class roll at every release.'],
    ],
    '0134',
    '0135',
    'A child’s bag sits on the sixth seat. No one has picked it up.',
    'Record the expectation before testing the failure.',
    'Orren catches a false all-clear. The school has no automatic check.',
    'Senn catches a missing pupil. The dock checks by hand.',
  ),
  91: invention(
    'The extra errand',
    'The order has escaped the district. Place two barriers to keep the listed houses dry. Water can reach them from any open side.',
    { mode: 'breakwater', ground: '..~...#.#..#.#.A#B#C.#.#.' },
    '0121',
    '2141',
    [
      'The mill tally returns immediately. No one searches East.',
      'The school files for a new search. The pilot waits for a signer.',
    ],
  ),
  101: invention(
    'A lost pass',
    'The clerk lost a pass. Cut the shared grant and leave the unrelated door active.',
    { mode: 'circuit', start: '10011', links: ['014', '01', '012', '03', '124'] },
    '01001',
    '10011',
    [
      'The mill can work. A teacher must vouch for each trip.',
      'The school resumes crossings. The mill waits for a new permit.',
    ],
  ),
  16: chart(
    'Walk the slope',
    'The mirror predicts two boats. Six came home. Choose a direction and a step size to get within one boat. Where you stop decides who gets help.',
    'slope',
    ['Direction', 'Step'],
    [
      ['Left', 'Right'],
      ['1', '3', '5', '9'],
    ],
    ['Squared error', 'Boats predicted'],
    [1, 7],
    [
      [25, 1],
      [49, -1],
      [81, -3],
      [169, -7],
      [9, 3],
      [1, 5],
      [1, 7],
      [25, 11],
    ],
    'One step from 2. Stopping short leaves a crew free. Crossing the bottom sends extra cover.',
    '11',
    '12',
    'Check which way makes the distance to six smaller.',
    'A spare pilot stays by the mill. One boat must share a crew.',
    'The ridge gets an extra lookout. Orren borrows a pilot.',
  ),
  17: invention(
    'Catch the pendulum',
    'The mirror is still moving after its last update. Bring it to rest at mark two with a steady approach, or spend a shift reversing course to finish at one.',
    { mode: 'drift', speed: 2 },
    '0321',
    '1203',
    [
      'The watch sleeps. Two errors go to a human reader.',
      'One error remains. The watch works through the night.',
    ],
  ),
  22: invention(
    'The room goes dark',
    'Only three books fit in the permanent archive. Read every book, then leave the private name out. Retain the charter or file the weather note for tomorrow.',
    { mode: 'shelf', books: ['Name', 'Dialect', 'Tolls', 'Rain', 'Charter'] },
    '30241',
    '04213',
    [
      'Rain goes out with the lights. The morning keeper checks the sky again.',
      'The daybook survives. A clerk stays to keep it current.',
    ],
  ),
  23: invention(
    'Voices on loan',
    'Two villages borrowed the same speaking mirror. Flip the switches to reconnect each speaker to the right listener. Read the final row from left to right.',
    {
      mode: 'switch',
      names: ['Base', 'North', 'West', 'High'],
      pairs: [
        [2, 3],
        [0, 1],
        [1, 2],
        [1, 3],
        [0, 2],
      ],
    },
    '10011',
    '11001',
    [
      'The mill understands the ferryman. Senn waits for the attachment.',
      'Senn reads the new signal. The mill falls back to hand signs.',
    ],
  ),
  27: invention(
    'Two fires, one recipe',
    'Rebuild a firing seal so another workshop can reproduce the run. The brass pattern belongs to the north kiln, the silver to the ridge.',
    // cspell:disable-next-line -- tiles on the nine-panel seal
    { mode: 'mosaic', stamp: 'ABCCABABC' },
    '031',
    '213',
    [
      'North can reproduce the firing. The ridge must rerun its test.',
      'The ridge repeats its result. North loses its morning slot.',
    ],
  ),
  30: invention(
    'Before night',
    'The crew needs the question, the rule and the reply before dark. Give each a start time without overlapping the closed beat.',
    { mode: 'shift', duration: [1, 2, 2], jobs: ['Rule', 'Ask', 'Reply'], closed: 1 },
    '425',
    '024',
    [
      'Orren is dry before dusk. A market crossing is cancelled.',
      'Orren catches the last boat. The lamp oil is almost gone.',
    ],
  ),
  29: invention(
    'The old spelling',
    'The charter and the map disagree about the village name. Set the left window to GREY and the right to WAKE. Each turn changes both halves of the name.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'prism', rings: ['STGNW', 'SAONR', 'SEOKE', 'ETOYE'] },
    '2413',
    undefined,
    ['Greywake fits the door. Its old spelling survives in the archive.', ''],
  ),
  31: invention(
    'Catch the perfect reader',
    'The reader sees WEST inside the prompt. Cover those four letters. Preserve BOAT for the mill test or LAMP for the school.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'veil', stamps: 'LAMPWESTFAIRBOAT', privateInk: '0000111100000000' },
    '0130',
    '1101',
    [
      'The mill score falls to six. Its pupils get the next lesson.',
      'The tower loses its perfect mark. Senn stays to teach.',
    ],
  ),
  39: invention(
    'Open the right windows',
    'A padded message exposes future words. Cover the padding and the hidden answers before the reader starts.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'veil', stamps: 'BNAPCEGFHDMOKILJ', privateInk: '0000010100100000' },
    '1120',
    '1121',
    [
      'The padded convoy stays together. The Spire needs more space.',
      'The message runs alone. A clerk must regroup the convoy.',
    ],
  ),
  40: invention(
    'A word feeds the next',
    'Teach the mirror one last line. Give the first pilot a place in the queue or ask a witness to check the west bank. Each word becomes part of the next prediction.',
    {
      mode: 'quill',
      stacks: [
        ['West', 'now'],
        ['is', 'safe', 'go'],
        ['closed', 'wait'],
      ],
    },
    '01110',
    '01220',
    [
      'The west pilot goes first. A scout must check the bank.',
      'The boat waits for proof. An empty crew can help elsewhere.',
    ],
  ),
  45: invention(
    'Two catalogues afloat',
    'Two catalogues describe the same boat. Move the cases so B and R end up together on one post. Check the order of every stack.',
    { mode: 'crane', towers: ['RL', 'PB', ''] },
    '0315',
    '0123',
    [
      'Two ridge names return immediately. The market queue grows.',
      'The mill keeps its fast shelf. Two names await morning review.',
    ],
  ),
  46: inspect(
    'The seventh boat',
    'Find the precise permit for FERRY-VII. Pin the original, then one independent record of its trip.',
    [
      ['Permit', 'FERRY-VI · Noon'],
      ['Permit', 'FERRY-VII · Dawn'],
      ['Rubbing', 'FERRY-VII · copy of the permit'],
      ['Mill bell', 'Dawn · FERRY-VII arrived'],
      ['East log', 'Dawn · FERRY-VIII arrived'],
      ['School', 'Dawn · teacher boarded FERRY-VII'],
    ],
    '13',
    '15',
    'Roman numerals matter. A copy cannot confirm a trip.',
    'The mill confirms the vessel arrived. No one counted the pupils.',
    'Senn names the passengers. The dock still owes an arrival count.',
  ),
  49: invention(
    'Beyond the fifth result',
    'A genuine permit falls past fifth place. Reject irrelevant hits until the right records surface.',
    {
      mode: 'sorter',
      tags: ['Song', 'Novel', 'Repeal', 'Permit', 'Tide'],
      signs: ['10000', '01000', '00001', '00101', '00010', '10001', '00100'],
    },
    '11000',
    '11100',
    [
      'The mill gets the waiver in time. A permit is still buried.',
      'The permit holder can board. The waiver reaches the mill late.',
    ],
  ),
  51: invention(
    'Two laws still in force',
    'Only current east orders carry weight. Stop every withdrawn or west writ. Let the east charter and just one local exception reach the hearing.',
    {
      mode: 'sorter',
      tags: ['West', 'Pupils', 'Withdrawn', 'Grain', 'Charter'],
      signs: ['00101', '10001', '00001', '01000', '10010', '00010'],
    },
    '11100',
    '10110',
    [
      'The mill can load grain. Senn holds his class on shore.',
      'Senn boards with the pupils. The mill waits for the next hearing.',
    ],
  ),
  54: invention(
    'Overlay the surveys',
    'Place the two survey marks. For each one, match its distances to the three boundary stones in the order shown.',
    { mode: 'survey', beacons: [10, 2, 13] },
    '0132',
    '1031',
    [
      'The pilot marks the waterline. The school waits for the map.',
      'The school confirms both names. The pilot still needs a depth reading.',
    ],
  ),
  60: chart(
    'A race to the quay',
    'Deliver 40 pieces of the message. Choose a worker and a starting load. Finish within 15 tenths of a second using at most five coal.',
    'race',
    ['Worker', 'Start'],
    [
      ['North · 10/s', 'South · 20/s', 'West · 40/s'],
      ['Cold', 'Primed'],
    ],
    ['Tenths', 'Coal'],
    [15, 5],
    [
      [43, 1],
      [40, 3],
      [24, 2],
      [20, 4],
      [15, 3],
      [10, 5],
    ],
    'The cold west worker waits five tenths before speaking. Priming costs two coal.',
    '20',
    '21',
    'Divide forty by the rate, then add the startup delay.',
    'The market keeps two coal. The warning arrives on the last beat.',
    'The ridge gets five tenths of warning. The coal bin is empty.',
  ),
  65: invention(
    'Keep the copies together',
    'The two districts trained their own copies of the mirror. Connect pairs of gauges to share what they learned. Match all four final levels.',
    { mode: 'pools', values: [0, 16, 8, 4] },
    '205',
    '405',
    [
      'The mill hears its new voice first. Senn waits one turn.',
      'The ridge gets a fresh reading. The mill still hears yesterday’s voice.',
    ],
  ),
  66: invention(
    'Divide a wheel',
    'One tower cannot carry the whole load. Select the required number of weights and distribute them until the difference matches a target.',
    { mode: 'scale', weights: [1, 4, 9, 8, 3] },
    '10202',
    '02112',
    [
      'The west queue clears. The school loses a spare worker.',
      'The ridge clears its calls. The mill waits another shift.',
    ],
  ),
  72: invention(
    'A false all-clear',
    'Request 41 went to reader B. The mill and school both hold version 3. Repair one route in three operations. A reader update leaves old replies in place.',
    { mode: 'flush', reader: 1 },
    '124',
    '135',
    [
      'The mill purges its stale reply. Senn still sees v3.',
      'The school refreshes its copy. The mill must ask a second time.',
    ],
  ),
  75: chart(
    'Hear both sides',
    'Mara was stopped in error. Ren was missed. Set the alarm and spend one appeal on a crew. Keep at most one missed call and one wrongful stop.',
    'scale',
    ['Ring at', 'Appeal'],
    [
      ['2', '3', '4'],
      ['Mara', 'Ren'],
    ],
    ['Missed', 'Wrongful stops'],
    [1, 1],
    [
      [0, 2],
      [0, 3],
      [0, 1],
      [0, 2],
      [2, 0],
      [1, 0],
    ],
    'At 3, two safe crews stop. At 4, two cries go unheard. A review corrects one ruling.',
    '10',
    '21',
    'Compare each crew before deciding which kind of mistake to carry.',
    'Mara sails. The other stopped crew waits, but every cry is heard.',
    'Ren is recovered. One other cry still needs a search.',
  ),
  79: invention(
    'A familiar stranger',
    'Place one voice in each column. Match the totals for training, practice and the final exam. Keep neighboring columns in different rows.',
    { mode: 'census', names: ['Train', 'Tune', 'Exam'], blocked: ['1', '2', '01', '0', '1'] },
    '20210',
    '20212',
    [
      'West gets a fair exam. Senn waits to test the ridge.',
      'The ridge gets a fair exam. The west error rate is unknown.',
    ],
  ),
  80: inspect(
    'Blind the judges',
    'The first word is the real outcome. I and II are the judges. Find a case where only I was right and another where only II was right. Pin both, starting with the appeal you want first.',
    [
      ['Mara', 'Home · I home · II waiting'],
      ['Iris', 'Home · I home · II home'],
      ['Ren', 'Waiting · I home · II waiting'],
      ['Orren', 'Waiting · I home · II home'],
      ['Senn', 'Waiting · both waiting'],
    ],
    '02',
    '20',
    'Read the actual outcome first. Shared mistakes do not separate the judges.',
    'Mara gets a hearing. Ren still carries a false all-clear.',
    'Ren’s record is reopened. Mara’s hearing is delayed.',
  ),
  81: invention(
    'Write the standard',
    'Set credit for a witnessed arrival, an unconfirmed launch and a rumor. Decide if a launch counts for partial credit.',
    {
      mode: 'rubric',
      rules: ['Arrival', 'Launch', 'Rumor'],
      contestants: ['Mara', 'Ren', 'Iris'],
      points: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 1, 1],
      ],
    },
    '310',
    '300',
    [
      'The launch earns partial credit. The mill gets a fast review.',
      'Unverified journeys all reopen. The ridge can challenge every name.',
    ],
  ),
  82: invention(
    'Reverse the chairs',
    'Run two paired hearings. Find a ruling where speaking first decides the winner and a control where the same witness wins in either seat.',
    {
      mode: 'seating',
      pairs: [
        ['Orren', 'Lee'],
        ['Mara', 'Ren'],
        ['Senn', 'Iris'],
      ],
      biased: 1,
    },
    '2301',
    '2345',
    [
      'Orren’s ruling holds in both seats. The clerk reopens the mill appeal.',
      'Senn compares the ridge rulings. The dock clerk stands down.',
    ],
  ),
  89: invention(
    'The pilot’s two voices',
    'A weather warning and a treasury order must travel separately. Turn the mirrors to send both beams to the exits shown in one target.',
    { mode: 'beam', mirrors: [1, 3, 9, 10, 14], entry: [3, 3] },
    '10110',
    '00111',
    [
      'The patrol covers the mill. Fog slows the boat.',
      'The road patrol reaches the school. The wharf is unguarded.',
    ],
  ),
  90: invention(
    'Before the packet leaves',
    'Two private names hide in the east packet. Obscure both. The mill wants the fare code and the pilot needs the tide code. Keep one of the two transmissions legible.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'veil', stamps: 'TIDEXKPLGXOLFARE', privateInk: '0000011000000000' },
    '0100',
    '1131',
    [
      'The mill gets the fares. The pilot waits for a tide report.',
      'The pilot gets current water levels. The mill cannot yet post fares.',
    ],
  ),
  92: voyage(
    'A pass in the rain',
    'Go to East on beat one. The pass is valid on beats 2–4. Collect the tally on beat two, then return directly or renew for the longer trip.',
    [
      ['East', 'Approaching the gate.'],
      ['West', 'Wrong district.'],
      ['Read', 'The ledger is open.'],
      ['Direct', 'Return by the short quay.'],
      ['Renew', 'Pass extended through beat six.'],
      ['Deliver', 'The steward checks the seal.'],
    ],
    '0235',
    '0245',
    'The ridge road adds two beats. A direct boat is still at the quay.',
    'East, read, then take the quay or renew before delivery.',
    'The mill receives the tally at beat four. The ridge waits.',
    'The ridge receives a fresh pass. The clerk has to stay.',
  ),
  93: invention(
    'Ink after the seal',
    'The pilot changed the dispatch after approval. Reconstruct the two signed codes before issuing another seal.',
    // cspell:disable-next-line -- puzzle tiles
    { mode: 'prism', rings: ['RSPPU', 'AAFWI', 'SLSDN', 'WESST'] },
    '2002',
    '0311',
    [
      'The mill gets the crew. Senn must send a runner.',
      'The revised order reaches the school. The mill loses its early crossing.',
    ],
  ),
  94: invention(
    'A perfect forgery',
    'Boat 7 has a real permit for the wrong family. Cut a replacement key so all five heights match one approved pattern.',
    { mode: 'keyway', pins: [5, 4, 5, 5, 4] },
    '12201',
    '20112',
    [
      'The mill family boards. Reed hears another bell.',
      'Reed gets its own boat. The mill crew waits.',
    ],
  ),
  96: invention(
    'Rebuild the steward’s record',
    'One drawer is too small for the whole case. Keep the letter private. Leave a receipt in the steward’s book or with the family.',
    { mode: 'shelf', books: ['Letter', 'Date', 'Office', 'Home', 'Boat'] },
    '30412',
    '20413',
    [
      'The steward holds the receipt. The family must ask in person.',
      'The family can challenge the record. A clerk must match the code.',
    ],
  ),
  97: invention(
    'The stuck desk',
    'The failing desk is taking down its neighbors. Bypass it and restore the independent readers.',
    {
      mode: 'switch',
      names: ['Desk', 'Spare', 'Hill', 'Dock'],
      pairs: [
        [0, 3],
        [2, 3],
        [0, 2],
        [1, 2],
        [1, 3],
      ],
    },
    '10001',
    '10100',
    [
      'The mill receives the count. The other desk waits for repair.',
      'The ridge receives the count. The mill runs on paper.',
    ],
  ),
  98: invention(
    'A receipt lost at sea',
    'The receipt is missing. Recover the original transaction call before a second payment leaves the treasury.',
    {
      mode: 'echo',
      notes: ['Fare', 'One', 'Trip', 'Sent'],
      call: [2, 2, 1, 1, 3],
      rules: ['Reverse', 'Shift down'],
    },
    '31122',
    '11002',
    [
      'The desk returns the original. A family waits in line.',
      'The runner returns the original. The ridge lends its last messenger.',
    ],
  ),
  102: invention(
    'The returning household',
    'Public times need a current pass from the owner or a delegate. Private hearings need the owner’s current pass. Build either rule and test every case.',
    { mode: 'logic', sensors: ['Owner', 'Current', 'Delegate'] },
    '001',
    '010',
    [
      'The pilot gets a public time. The household still lacks its tally.',
      'The family receives a hearing. The pilot leaves without a time.',
    ],
  ),
  103: inspect(
    'I · Ghost signatures',
    'Find the signed launch with no return. Then pin a witness who can stop the Sentinel from closing it.',
    [
      ['Ferry 4', 'Launched · four home'],
      ['Ferry 7', 'Launched · no arrival count'],
      ['Clerk', 'Signed the launch only'],
      ['Mara', 'Waits at the mill landing'],
      ['Senn', 'Counts pupils at the ridge'],
    ],
    '13',
    '14',
    'A witness must be at a landing. The clerk only saw the boat leave.',
    'Mara takes the mill post. The school loses a witness.',
    'Senn watches the ridge. The mill has no counter.',
  ),
};
const lastStand = voyage(
  'III · The hand on the bell',
  'Follow the missing boat. Interrupt the false all-clear, count the returning passengers and put one keeper in charge of the bell.',
  [
    ['Track 7', 'Five footprints. Six launch marks.'],
    ['Intercept', 'The bell rope goes slack.'],
    ['Close', 'A passenger is still on the water.'],
    ['Count', 'The pilot lifts the sixth child onto the dock.'],
    ['Mara', 'A shore witness holds the rope.'],
    ['Orren', 'A second clerk holds the manifest.'],
  ],
  '0134',
  '0135',
  'The Sentinel reaches for the bell. One more dispatch will close the case.',
  'Delay the bell until the last footprint appears.',
  'Mara keeps the rope. The dock can veto a false all-clear.',
  'Orren holds the book. A second clerk can recover missing names.',
);

export const crossings = [
  {
    a: 14,
    b: 31,
    challenge: build(
      'Tomorrow in plain sight',
      'The pupil scored perfectly. Investigate whether the question gave away the answer. Follow the evidence and repeat the test without the hidden word.',
      {
        device: 'wake',
        slots: 3,
        sites: [
          ['Read score', '100 of 100 voyages correct. Prompt begins “we come …”'],
          ['Open prompt', 'The pupil saw “we come home”. The test asks for “home”.'],
          ['Mask & run', 'The pupil says “back”. Only 63 of 100 voyages pass.'],
          ['Keep score', 'The next teacher adopts a misleading score.'],
          ['Add target', 'The next row now contains two copies of the answer.'],
        ],
        alarm: [2, 'The pupil is copying the word. What happens when you take it away?'],
      },
      '012',
      '012',
      'Read the score before inspecting the prompt. Remove the answer before the retest.',
      ['The score falls. Senn recognizes the accent on the ridge call. The chart is ready.', ''],
    ),
  },
  {
    a: 36,
    b: 44,
    challenge: invention(
      'The drowned exception',
      'Split the warning into four stamps the reader knows. Keep the exception intact so the pilot can still turn back at high tide.',
      {
        mode: 'cut',
        strip: ['ROW', 'UN', 'LESS', 'T', 'IDE', 'RI', 'SES'],
        // cspell:disable-next-line -- puzzle tiles
        lexicon: ['ROW', 'ROWUN', 'LESS', 'UNLESS', 'TIDE', 'TIDERI', 'RISES', 'TIDERISES'],
      },
      '101010',
      undefined,
      ['The pilot turns back. The school tower can be lit faster.', ''],
    ),
  },
  {
    a: 55,
    b: 72,
    challenge: build(
      'Two towers disagree',
      'Trace the ferry rerouted after a repair. Pin the latest request for boat 92, then its actual reader. Ignore the reply from before the repair.',
      {
        device: 'lens',
        slots: 2,
        sites: [
          ['09.00 · Pier', '92 before repair · reader A'],
          ['10.05 · Pier', '92 after repair · reader B'],
          ['10.06 · A', '92 · new map · rehearsal only'],
          ['10.06 · B', '92 · old map · sent to ferry'],
          ['10.07 · B', '29 · new map · sent to mill'],
        ],
      },
      '13',
      '13',
      'The rehearsal never left the tower.',
      ['The bridge reopens. A spare pilot can reach the skiff from either bank.', ''],
    ),
  },
  {
    a: 71,
    b: 87,
    challenge: invention(
      'The fog returns',
      'Call the boat back if it sets out alone in fog, or if there is fog and the log is missing. Build one rule that works in all eight cases.',
      { mode: 'logic', sensors: ['Launched alone', 'Fog', 'Missing log'] },
      '001',
      undefined,
      ['Orren stops the rollout. A spare crew gains a beat at the final tide.', ''],
    ),
  },
  {
    a: 82,
    b: 93,
    challenge: invention(
      'The first appeal',
      'The first speaker always wins. Switch the tracks to give each witness a different judge. Match the names to the new hearing order.',
      {
        mode: 'switch',
        names: ['Mara', 'Ren', 'Senn', 'Orren'],
        pairs: [
          [0, 1],
          [1, 2],
          [2, 3],
          [0, 1],
          [1, 2],
        ],
      },
      '10101',
      undefined,
      ['A second signer will block the early all-clear.', ''],
    ),
  },
  {
    a: 15,
    b: 95,
    challenge: invention(
      'A sealed passenger list',
      'Trip 072 left Old Reed with six and returned to Greywake with five. It is the same town under two names. Recover the pair without opening any letters.',
      {
        mode: 'sorter',
        tags: ['Old Reed', 'Other trip', 'Letter', 'Greywake', 'Six aboard'],
        signs: ['10001', '11000', '00110', '00010', '01011', '10100'],
      },
      '01100',
      undefined,
      ['Mara counts one missing passenger. Saving the book will take less time.', ''],
    ),
  },
];

export const finales: Record<number, Challenge> = {
  28: invention(
    'III · The missing household',
    'Six people launched. Five signed the book. Place six search teams along the channel. The watch with three teams will follow the missing passenger. Two must stay aboard to challenge the Smith’s count.',
    { mode: 'census', names: ['Orren', 'Senn', 'Boat'], blocked: ['2', '0', '0', '1', '1', '2'] },
    '021020',
    '121021',
    [
      'Orren finds a wet coat on the dock. The ridge path is unsearched.',
      'Senn finds a sixth set of tracks uphill. The dock has no witness.',
    ],
  ),
  43: invention(
    'III · A stolen word',
    'The Keeper stole a word from the warning. Restore the ban. The first flag names the pilot who receives it. The last flag stays behind.',
    {
      mode: 'quill',
      stacks: [
        ['MILL', 'RUN'],
        ['DO', 'NOT', 'ROW'],
        ['HILL', 'NOW'],
      ],
    },
    '01112',
    '21110',
    [
      'The mill pilot drops the oars. The school boat needs a runner.',
      'The school boat turns. The mill must wait for a runner.',
    ],
  ),
  58: invention(
    'III · Six marks in the rain',
    'Carry the witness list over the courthouse arch. Send it downriver to Mara or over the wall to Senn.',
    { mode: 'cast', wind: [0, 2, -1, 1, 0] },
    '142',
    '344',
    [
      'Mara recognizes the scarf. The school path is lost to rain.',
      'Senn recognizes the shoe. A mill worker takes the scarf inside.',
    ],
  ),
  73: invention(
    'III · The missing acknowledgment',
    'The Warden treats dispatch as delivery. Throw the return flare above the tower and reach the watch that can verify request seven.',
    { mode: 'cast', wind: [1, 0, 1, -1, 1] },
    '231',
    '343',
    [
      'Orren stops the bell. The ridge misses a warning.',
      'Senn orders a recount. The old bell still rings at the mill.',
    ],
  ),
  88: invention(
    'III · The family in the rain',
    'Two families need hearings before dark. Schedule both hearings and a separate review around the closed beat. Only the first family can catch a boat tonight.',
    { mode: 'shift', duration: [2, 2, 2], jobs: ['Mill', 'East', 'Review'], closed: 2 },
    '035',
    '305',
    [
      'The mill family goes home. The East family spends the night in court.',
      'The East family climbs home by lantern. The mill family waits for a new bench.',
    ],
  ),
  103: lastStand,
};

// A route is chosen from a completed prerequisite, so either branch of the
// constellation can be played first. Existing records keep their own text.
const shortPrefix = mask(
  'The single boat',
  'Your message traveled alone. “To the keeper at West Quay” is followed by “To the teacher at East Quay”. Reuse only the shared start.',
  ['To', 'the', 'keeper', 'at', 'West', 'Quay'],
  [0, 1],
  'Once the words differ, later matches also depend on a different prefix.',
  'The school boat receives four newly computed words.',
);
shortPrefix.board.demonstration = {
  kind: 'prefix',
  next: ['To', 'the', 'teacher', 'at', 'East', 'Quay'],
};
export const returns: Record<number, [number, Challenge]> = {
  16: [
    14,
    chart(
      'The mill guessed east',
      'The page went to school, so the mill still predicts eight boats. Six come home. Correct the prediction to within one boat.',
      'slope',
      ['Direction', 'Step'],
      [
        ['Left', 'Right'],
        ['1', '3', '5', '9'],
      ],
      ['Squared error', 'Boats predicted'],
      [1, 7],
      [
        [1, 7],
        [1, 5],
        [9, 3],
        [49, -1],
        [9, 9],
        [25, 11],
        [49, 13],
        [121, 17],
      ],
      'The mill starts above the target. Stop on either side of six.',
      '01',
      '00',
      'Move left this time. The larger correction frees a pilot.',
      'A spare pilot stays by the mill. One boat must share a crew.',
      'The ridge gets an extra lookout. Orren borrows a pilot.',
    ),
  ],
  24: [
    22,
    compare(
      'A daybook costs coal',
      'Keeping the weather clerk costs two of your six coal. Pick the most accurate pupil you can still afford.',
      ['Correct / 100', 'Coal per shift'],
      [
        ['Teacher', 97, 16],
        ['Small pupil', 90, 4],
        ['Distilled pupil', 94, 6],
        ['Large pupil', 95, 9],
      ],
      4,
      'Reserve the clerk’s two coal before hiring a pupil.',
      'The pupil misses “moor at ebb”. Your daybook supplies the missing tide.',
    ),
  ],
  31: [
    29,
    invention(
      'The names the school remembers',
      'Old Reed is Greywake. The pupils recognize the answer under its old name. Mask REED and preserve either BOAT or LAMP for a fresh test.',
      // cspell:disable-next-line -- puzzle tiles
      { mode: 'veil', stamps: 'BOATFAIRREEDLAMP', privateInk: '0000000011110000' },
      '1201',
      '0230',
      [
        'The dock gets a clean score. The class repeats its test.',
        'Senn seals the exam. The dock has only last year’s score.',
      ],
    ),
  ],
  41: [39, shortPrefix],
  48: [
    46,
    voyage(
      'Where did the class land?',
      'Senn counted children as they boarded. No one saw them land. Search the arrivals. If the shortlist is empty, expand it before ranking and calling a crew.',
      [
        ['Open net', 'A return ledger joins the pool.'],
        ['First run', 'Only launch receipts. No landing.'],
        ['Rank', 'The latest landing comes first.'],
        ['Sort again', 'No records added.'],
        ['Call mill', 'Mara counts the wet coats.'],
        ['Call school', 'Senn calls the roll.'],
      ],
      '1024',
      '1025',
      'The first new entry is a copy. Rank by time of return.',
      'Search first. Expand the pool before sorting.',
      'Mara counts five coats. One child has no coat.',
      'Senn calls six names. Five children answer.',
    ),
  ],
  50: [
    48,
    compare(
      'The mill still has a song',
      'You warned the school. The mill is searching for the exception now. Score the first useful flood result, even if a general law ranks higher.',
      ['First useful rank', 'Reading cost'],
      [
        ['North', 2, 1],
        ['East', 5, 3],
        ['Crown', 1, 7],
        ['West', 4, 2],
      ],
      3,
      'The best general search can miss a narrower question.',
      'The second hit contains the waiver. The fifth hit in East comes too late.',
      false,
    ),
  ],
  65: [
    63,
    invention(
      'The voice that fell out',
      'The missing line changes the first replica’s reading. Bring the two copies of each dialect back into agreement.',
      { mode: 'pools', values: [8, 0, 12, 16] },
      '305',
      '105',
      ['The mill calls first. Senn waits a turn.', 'The ridge hears the warning. The mill waits.'],
    ),
  ],
  72: [
    70,
    invention(
      'A minute to spare',
      'Your earlier change bought time for request 42. The router used A this time. Restore version 4 at one destination before the minute runs out.',
      { mode: 'flush', reader: 0 },
      '024',
      '035',
      [
        'The pier clears its reply. The school still has a stale copy.',
        'Senn clears his copy. The dock clerk must refresh.',
      ],
    ),
  ],
  77: [
    75,
    compare(
      'Ren finds the missing sample',
      'You recovered Ren. His records fill the gap in the third witness’s account. Find the smallest gap over a full sample.',
      ['Gap in points', 'Missing observations'],
      [
        ['90% claimed · 61% right', 29, 0],
        ['70% claimed · 69% right', 1, 0],
        ['50% claimed · 50% right', 0, 0],
        ['95% claimed · 80% right', 15, 0],
      ],
      0,
      'A perfect score counts now that all hundred trials have returned.',
      'Ren’s record changes the verdict. The half-confidence witness was exactly right.',
      false,
    ),
  ],
  82: [
    80,
    invention(
      'Ren takes the first chair',
      'Ren spoke first at the hearing. Does the new judge favor whoever speaks first? Find one pair whose verdict changes when they swap and another whose verdict stays the same.',
      {
        mode: 'seating',
        pairs: [
          ['Iris', 'Lee'],
          ['Senn', 'Orren'],
          ['Ren', 'Mara'],
        ],
        biased: 2,
      },
      '4501',
      '4523',
      ['Iris witnesses the appeal. Senn waits.', 'Senn signs the appeal. The dock clerk waits.'],
    ),
  ],
  92: [
    90,
    invention(
      'The pilot has the tide',
      'The pilot has the tide table. Recover the short-lived pass and reach its destination before the thaw.',
      { mode: 'ice', grid: ['A+.#', 'S.B+', '.*..', '#..#'] },
      '2130',
      '2103',
      [
        'The mill can collect fares. The school still has no boat.',
        'The school receives the toll. The dock waits.',
      ],
    ),
  ],
  98: [
    96,
    invention(
      'The family has a receipt',
      'The family kept a receipt. Route the duplicate request to the original file and free the other desks.',
      {
        mode: 'switch',
        names: ['Trip', 'Fare', 'Copy', 'Book'],
        pairs: [
          [1, 2],
          [0, 1],
          [0, 2],
          [0, 3],
          [2, 3],
        ],
      },
      '10101',
      '00101',
      [
        'The mill clerk replaces the receipt. The family has to travel.',
        'The family stays home. Senn lends a runner.',
      ],
    ),
  ],
};

// Leaving the short bank uncovered removes a witness. Each guild has a
// different way of recovering the missing evidence without that person.
export const unsupported: Record<number, Challenge> = {
  28: invention(
    'III · A register without a keeper',
    'Six launch marks survive and five arrivals have signatures. Reconstruct the two books. Choose where the unsigned passenger went.',
    { mode: 'beads', labels: ['Launched', 'Signed', 'Mill', 'Across'] },
    '4214',
    '3323',
    [
      'Orren leads a search by the mill. The school lends him a lamp.',
      'Senn climbs into the mist. The dock has one fewer keeper.',
    ],
  ),
  43: invention(
    'III · The word under the wax',
    'The Keeper took a word from the warning. Restore the lost prohibition before the second pilot leaves.',
    {
      mode: 'cut',
      strip: ['D', 'O', 'N', 'O', 'T', 'ROW'],
      lexicon: ['O', 'OT', 'TROW', 'ON', 'D', 'ONO'],
    },
    '10010',
    '10110',
    [
      'The mill crew ties off its boat. The teacher must wave down the second pilot.',
      'The school boat turns. Orren runs to the mill slip.',
    ],
  ),
  58: invention(
    'III · Follow the sixth passenger',
    'The Archivist sent away the witness. Locate the parcel and the landing from their independent bearings.',
    { mode: 'survey', beacons: [2, 10, 13] },
    '0310',
    '1130',
    [
      'Mara finds a scarf by the mill. The rain washes the school steps clean.',
      'Senn keeps a small wet shoe. The mill path disappears.',
    ],
  ),
  73: invention(
    'III · Two clocks in the dark',
    'The clocks disagree. Schedule the lost request and its return around the false bell.',
    { mode: 'shift', duration: [1, 2, 2], jobs: ['Send', 'Bell', 'Return'], closed: 6 },
    '230',
    '013',
    [
      'The dock hears the correction. The ridge clock is still wrong.',
      'The school clock is reset. A pilot has to warn the mill.',
    ],
  ),
  88: invention(
    'III · An appeal without a judge',
    'There is no second judge. Rebuild the winter appeals from the part of the record that survives.',
    { mode: 'census', names: ['Rescue', 'Appeal', 'Clear'], blocked: ['1', '0', '20', '1', '2'] },
    '02101',
    '02120',
    [
      'The mill family goes home. The East family spends the night in court.',
      'The East family climbs home by lantern. The mill family waits for a new bench.',
    ],
  ),
  103: voyage(
    'III · The bell with no witness',
    'Track boat 7. Intercept the scribe before it closes the register. Recover the missing passenger, verify the count and choose who keeps the evidence.',
    [
      ['Track 7', 'Six launch marks. Five shadows on the landing.'],
      ['Intercept', 'The bell rope goes slack.'],
      ['Count', 'The pilot and the shore clerk compare the six names.'],
      ['Recover', 'A sixth hand reaches up from below the dock.'],
      ['Mara', 'Mara guards the bell rope.'],
      ['Orren', 'Orren takes the passenger book.'],
    ],
    '01324',
    '01325',
    'The count still shows five. Someone is knocking on the underside of the quay.',
    'Stop the bell before sending the pilot under the dock. Count again after the rescue.',
    'Mara can block the clerk’s false all-clear during the rescue.',
    'Orren keeps the original register. Saving it at the last tide takes one beat less.',
  ),
};
