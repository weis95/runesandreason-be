import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { z } from 'zod';
import { ring } from './chimes.js';
import { partnerQuest } from './consequences.js';
import { crossing, type Save } from './crossing.js';
import { stagesFor, type evidenceFor } from './missions.js';
import { simulateWatch, watches } from './night-watch.js';
import { crossings } from './operations.js';
import { rescueWork } from './rescue-work.js';

type Choice = [label: string, effect: string];
export interface Decision {
  key: string;
  title: string;
  story: string;
  options: Choice[];
  threshold?: number;
  boss?: number;
}
function event(threshold: number, title: string, story: string, ...options: Choice[]): Decision {
  return { key: 'tide' + threshold, threshold, title, story, options };
}
function policy(boss: number, title: string, story: string, ...options: Choice[]): Decision {
  return { key: 'guild' + boss, boss, title, story, options };
}
const decisions = [
  event(
    0,
    'The eighth light',
    'Seven bells sound the all-clear. High on the ridge, an eighth fire still burns. Name your rescue boat. Who should report back?',
    ['Mara', 'A passenger’s daughter will check the landing herself.'],
    ['Orren', 'The dispatch keeper will hold a place in the queue.'],
    ['Senn', 'The schoolmaster will translate a ridge signal.'],
  ),
  event(
    16,
    'Two families, one number',
    'A pair of wet receipts bears the same number. Mara recognizes her mother’s handwriting. Which record should your crew reopen?',
    [
      'The household ledger',
      'Mara starts matching names to passengers. The passenger book is easier to recover.',
    ],
    [
      'The route book',
      'Senn traces a village with two names. The scout can leave before launch for free.',
    ],
  ),
  event(
    32,
    'One boat at dusk',
    'Two districts need the same boat. The crew left on shore must wait for a relay.',
    ['Send it to the mill', 'The mill keeps a ready pilot. The ridge lights a second beacon.'],
    ['Send it up the ridge', 'The ridge gets a scout. The mill keeper waits for the next shift.'],
  ),
  event(
    48,
    'The empty seat',
    'The ferryman turns the book toward you. Six names. Five footprints. Mara puts a finger on the last line. “Where did my mother sit?”',
    [
      'Reopen the landing',
      'The keeper strikes out the all-clear. A shore witness joins the final count.',
    ],
    [
      'Follow the second receipt',
      'A runner follows the alias Old Reed. The east search takes one less beat.',
    ],
  ),
  event(
    64,
    'The keeper refuses',
    'Orren lays down his key. “I can promise a boat left. Who can promise anyone came home?”',
    [
      'Give the shore a veto',
      'A witness will stop a premature all-clear before it closes the case.',
    ],
    [
      'Require a second record',
      'A second register helps retrieve the passenger book. It cannot stop a careless signature.',
    ],
  ),
  event(
    80,
    'The storm rehearsal',
    'A bolt splits the relay tower. Choose the backup your crew will carry through the final tide.',
    ['Keep a reserve crew', 'You have one extra beat before darkness.'],
    ['Carry Senn’s short signal', 'Relight the school tower faster.'],
  ),
  policy(
    28,
    'The speaking mirror',
    'The Smith leaves two tested mirrors. Which one goes on the boat?',
    ['Winter dialects', 'Read the old name faster. Larger messages take longer.'],
    ['Lightweight pupil', 'Transmit quickly. Ask a local witness to check unfamiliar names.'],
  ),
  policy(
    43,
    'The last line',
    'Save a dispatch format for the next tide.',
    ['Short signal', 'Transmit faster. The west pilot needs more time to land.'],
    ['Full testimony', 'Carry the landing instructions. A longer relay saves time at the ridge.'],
  ),
  policy(
    58,
    'The twin names',
    'Decide which copy the tower will keep ready.',
    ['Linked registers', 'Trace the alias faster. The count takes longer.'],
    ['Live landing book', 'Verify arrivals quickly. Ask Senn about older names.'],
  ),
  policy(
    73,
    'The night shift',
    'Only one crew can stay at the tower.',
    ['Priority lane', 'Prioritize the ridge pilot. The mill waits.'],
    ['Warm reserve', 'A standby pilot reaches the mill faster. The ridge waits.'],
  ),
  policy(
    88,
    'The right to appeal',
    'Whose word should interrupt the all-clear?',
    ['Early alarm', 'A duplicate order is flagged before a second boat leaves.'],
    ['Independent count', 'Speed up the count. Check duplicate calls yourself.'],
  ),
  policy(
    103,
    'The last signature',
    'Set the limits of the bone scribe’s authority.',
    ['Two signatures', 'An unverified all-clear needs a witness.'],
    ['Scoped dispatch', 'Release the mill boat faster. Audit the return yourself.'],
  ),
];
export interface RecordRow {
  quest: number;
  evidence?: ReturnType<typeof evidenceFor> | null;
}
function partnerCase(boss: number, save: Save) {
  const id = partnerQuest(boss);
  if (id === undefined) return undefined;
  const titles = [0, 1].map(
    (value) =>
      stagesFor(id, { ...save, choices: { ...save.choices, ['guild' + boss]: value } })[0].board
        .title,
  );
  return { id, titles };
}
const bridgeId = (a: number, b: number) => a * 1000 + b;

function finalRescue(save: Save) {
  const river = crossing(save),
    fresh = !river.old;
  const c = save.choices ?? {};
  const bridges = save.tide?.bridges ?? save.bridges ?? [];
  const flares = save.tide?.flares ?? save.flares ?? [];
  const has = (a: number) => bridges.some((k) => Math.floor(k / 1000) === a);
  const turns = save.turns ?? [];
  const done = (k: string) => turns.includes(k);
  const alert = c.guild88 === 0;
  const verdict =
    save.tide?.marks?.[103] ?? (!save.turns?.length ? save.decisions?.[103] : undefined);
  const block = c.guild103 === 0 || verdict === 0;
  // A plan transfers work between crews. Crossings unlock independent
  // shortcuts and never cancel a plan. Zero beats means a prepared order.
  const shift = (key: string) => (c[key] === 0 ? -1 : c[key] === 1 ? 1 : 0);
  const forge = shift('guild28'),
    vault = shift('guild43'),
    library = shift('guild58'),
    spire = shift('guild73');
  const chart = has(14) || c.tide16 === 1 || c.tide0 === 2;
  const swift = has(36) || c.tide80 === 1 || c.tide0 === 1;
  const tally = has(15) || c.tide16 === 0 || c.tide0 === 0;
  const pilots = has(55) || c.tide32 === 0;
  const reserve = [5, 28, 43, 58, 73, 88, 103].filter((id) => !flares.includes(id)).length;
  let budget = 9 + Number(Object.keys(c).length > 0) + Number(has(71)) + Number(c.tide80 === 0);
  const costs: Record<string, number> = {
    repair: 0,
    divert: 0,
    adrift: 0,
    listenMill: 0,
    listenHill: 0,
    listenReed: 0,
    east: 0,
    west: 0,
    carry: 0,
    lift: 0,
    tether: 1,
    survey: 2 + forge + library,
    scout: chart ? 0 : 1,
    signal: 2 - forge + vault,
    grey: 2 - vault + spire,
    reed: 1,
    mill: 2 - spire - Number(c.guild103 === 1),
    count: 2 - library - Number(c.guild88 === 1),
    close: 0,
    mistake: 0,
    skiff: 4 - Number(pilots) - Number(c.tide32 === 1) - Number(has(55)),
    ledger: 4 - Number(tally) - Number(has(15)) - Number(c.tide48 === 0 || c.tide64 === 1),
    beacon: 4 - Number(swift) - Number(has(36)) - Number(reserve >= 4),
    search: 3 - Number(c.tide48 === 1) - Number(has(14)),
    certify: 2 - Number(c.tide64 === 0) - Number(has(82)),
  };
  if (save.tide?.legacy || (turns.length && !save.tide)) {
    // Finish old crossings under their original prices until the next reset.
    budget = 9 + Number(c.guild73 === 1) + Number(has(71)) + (c.tide80 === 0 ? 2 : 0);
    costs.survey =
      chart || c.guild28 === 0 || c.guild43 === 1 || c.guild58 === 0 || c.tide48 === 1 ? 1 : 2;
    costs.signal = swift || c.guild28 === 1 || c.guild43 === 0 || c.guild73 === 0 ? 1 : 2;
    costs.grey = c.tide32 === 1 ? 1 : 2;
    costs.mill = pilots || c.guild103 === 1 ? 1 : 2;
    costs.count =
      tally || c.guild58 === 1 || c.guild88 === 1 || c.tide48 === 0 || c.tide64 === 1 ? 1 : 2;
    costs.scout = 1;
  }
  let minimum = 0;
  if (fresh) {
    if (verdict === 1) costs.ledger--;
    if (river.left > 0) costs.mill++;
    if (river.right > 0) costs.grey++;
    if (river.decision) {
      const shortages = river.left + river.right;
      costs.tether += Math.floor(shortages / 2);
      costs.beacon += Number(shortages >= 4);
    }
    if (river.decision && river.left === 0 && river.right === 0) costs.tether = 0;
    if (river.decision && has(55)) costs.tether = Math.max(0, costs.tether - 1);
    // A slow dispatch build must still have a route for both crews.
    minimum =
      Math.min(Math.max(0, costs.survey), costs.scout) +
      [costs.signal, costs.grey, costs.mill, costs.count].reduce((n, t) => n + Math.max(0, t), 0);
    budget = Math.max(minimum, budget);
  }
  // No negative price, even when two teams volunteer for the same job.
  for (const key of Object.keys(costs)) costs[key] = Math.max(0, costs[key]);
  const nightRules = save.tide ? save.tide.night : turns.length ? undefined : { ash: !!save.ash };
  const lateAid =
    !!river.critical &&
    (done('grey') || done('mill')) &&
    (river.critical === 'ridge') !== river.ridge;
  const plans = nightRules
    ? watches(
        river.marks,
        nightRules.ash,
        river.east,
        budget - minimum,
        lateAid,
        done('beacon'),
        done('ledger'),
      )
    : undefined;
  const together = river.pilot && river.school;
  const allLit = together && done('beacon') && done('ledger');
  const required =
    plans && !allLit
      ? !river.school || (together && !done('beacon'))
        ? plans.hearth
        : plans.rigging
      : undefined;
  if (required && together)
    required.title =
      required.kind === 'hearth'
        ? 'Heat the dark signal tower'
        : 'Secure the night watch on the mill roof';
  costs.night = required?.cost ?? 0;
  const boat = save.boat ?? 'Lantern';
  const reports: Record<string, string> = {
    night:
      required?.kind === 'hearth'
        ? together
          ? 'A watchman keeps the dark tower warm until dawn.'
          : 'Senn wakes to five spent logs and a classroom full of sleeping children.'
        : together
          ? 'The last watch crosses the roof under a safety line.'
          : 'The pilot clips into the line. It holds through the night.',
    repair: 'The line answers. A live signal can cross the river again.',
    adrift: 'An empty boat bumps the steps. A booking slip is caught on the seat.',
    divert: 'A loop of rope catches the skiff. The clerk tears up the false all-clear.',
    listenMill: river.calls[0].message,
    listenHill: river.calls[1].message,
    listenReed: river.calls[2].message,
    west: river.east
      ? 'The western pier is gone. That seal was from yesterday.'
      : 'The pilot finds the west steps under the fox seal.',
    east: !river.east
      ? 'The east steps are flooded. That seal was from yesterday.'
      : 'A heron marks the dry east steps.',
    lift: 'Orren lifts the pilot into the last seat. The class shelters with Senn.',
    carry: 'Senn boards with the pupils. The last seat is gone.',
    tether: 'Two crews splice their lines. The school boat tows the pilot home.',
    skiff: 'Orren hauls the stranded pilot aboard. The mill sends a second lamp.',
    ledger: 'Mara saves the original passenger book. Every family can challenge a missing name.',
    beacon: 'Senn relights the school tower. The next village can hear the warning.',
    search: 'The skiff searches the empty eastern channel. The last signal comes from the west.',
    certify: 'A second clerk checks the receipt. It proves departure only. The rescue stays open.',
    scout: 'A pilot takes a skiff ahead. Two fires mark one village. The west bank is clear.',
    survey: 'Old Reed and Greywake are the same village. The east landing is under water.',
    signal: 'Senn signals the west landing. The last line survived.',
    grey: boat + ' reaches Greywake. A dispatch receipt arrives.',
    reed: 'Both names point to the same village. The second district still waits.',
    mill: 'The mill crew is aboard. Their return record is still blank.',
    count: 'Two crews report back. Mara’s mother steps onto the dock.',
    mistake:
      'Two marks on paper, but one is from another crossing. Match today’s landing and check whether the pilot came home.',
    close: 'The ledger was closed on a launch receipt. The eighth fire is still burning.',
  };
  if (fresh && river.east) {
    reports.search = 'The western pier is gone. A heron marks the eastern landing.';
    reports.signal = 'Senn signals the east steps. The pupils hear the warning.';
    reports.survey = 'Both names share a district. The western pier has collapsed.';
    reports.scout = 'The pilot sees the heron. The east steps are clear.';
  }
  const used = turns.reduce((n, k) => n + costs[k], 0);
  const sent = turns.filter((k) => ['grey', 'mill', 'reed'].includes(k));
  const victory = done('count');
  const firstBoat = turns.findIndex((k) => sent.includes(k));
  const launch = turns
    .slice(0, firstBoat < 0 ? undefined : firstBoat + 1)
    .reduce((n, k) => n + costs[k], 0);
  const flooded = launch > 8;
  const late = used > budget || flooded;
  const lost = done('mistake') || river.wrong || done('close') || done('reed') || late;
  const effective = late ? turns.slice(0, -1) : turns;
  const saved = ['skiff', 'ledger', 'beacon'].filter((k) => effective.includes(k));
  if (
    fresh &&
    (effective.includes('lift') || effective.includes('tether')) &&
    !saved.includes('skiff')
  )
    saved.push('skiff');
  const ending =
    victory && !lost
      ? saved.length === 3 && (!fresh || river.school)
        ? 'Eight lights at dawn'
        : (fresh ? !river.school : sent[0] === 'mill')
          ? 'The last shift'
          : 'The light on shore'
      : undefined;
  const actions: { key: string; label: string; cost: number }[] = [];
  function offer(key: string, label: string) {
    if (!done(key)) actions.push({ key, label, cost: costs[key] });
  }
  const listening = [
    ['listenMill', 'Mill'],
    ['listenHill', 'Greywake'],
    ['listenReed', 'Old Reed'],
  ];
  const heard = listening.every(([key]) => done(key));
  const empty = done('adrift') && !done('divert');
  const work =
    river.work &&
    (empty || (!done('repair') && (done('scout') || done('survey')))) &&
    !lost &&
    !victory
      ? rescueWork(river.marks, river.east, empty)
      : undefined;
  const dilemma = fresh && sent.length === 1 && !river.held;
  const bank = fresh && river.east ? 'east' : 'west';
  if (work?.key === 'repair') offer(work.key, 'Restore the signal');
  if (work?.key === 'divert') {
    offer(work.key, 'Catch the drifting skiff');
  } else if (!lost && !victory && fresh && !river.resolved) {
    if (heard) {
      offer('east', 'Plot the east steps · Heron');
      offer('west', 'Plot the west pier · Fox');
    } else for (const [key, name] of listening) offer(key, 'Listen · ' + name);
  } else if (!lost && !victory) {
    if (!done('scout') && !done('survey')) {
      offer('survey', chart ? 'Trace the two village names' : 'Send a survey runner');
      if (!sent.length)
        offer(
          'scout',
          chart ? 'Use the scout’s chart before launch' : 'Scout with both pilots before launch',
        );
    }
    if (!work && (done('survey') || done('scout')))
      offer('signal', 'Relay the ' + bank + '-bank restriction');
    if (!done('signal') && !done('scout'))
      offer(
        'search',
        'Search the ' + (bank === 'west' ? 'east' : 'west') + ' channel for survivors',
      );
    if (done('signal') && !done('grey')) offer('beacon', 'Relight the school tower');
    if (!fresh || done('carry')) {
      if (done('mill') && !done('grey')) offer('skiff', 'Pick up the stranded pilot');
      if (done('grey') && !done('mill') && pilots)
        offer('skiff', 'Send the spare pilot to the skiff');
    }
    if (dilemma) {
      offer('lift', 'Bring the pilot · shelter the class overnight');
      offer('carry', 'Take the class · leave the pilot for a skiff');
      if (river.supplies) offer('tether', 'Join the two crews · tow both groups');
    }
    if (done('grey') && !done('night')) offer('ledger', 'Save the passenger book');
    if (sent.length < 2 && !dilemma) {
      offer('mill', 'Send a boat to the mill');
      if (done('signal')) offer('grey', 'Land at Greywake · ' + bank);
      if (!alert) offer('reed', 'Dispatch a second boat for Old Reed');
    }
    if (sent.length && !done('certify') && !done('night')) {
      if (!done('divert') && !block && !has(82) && c.tide64 !== 0)
        offer('close', 'Accept the dispatch as an all-clear');
      else offer('certify', 'Ask the witness to check the dispatch');
    }
    if (done('mill') && done('grey')) {
      if (required && !done('night')) offer('night', required.title);
      else offer('count', 'Verify both return manifests');
    }
  }
  return {
    river: fresh
      ? {
          work: work
            ? { key: work.key, title: work.title, task: work.task, field: work.field }
            : undefined,
          night: actions.some((a) => a.key === 'night') ? required : undefined,
          watchCosts:
            plans && !allLit && !done('night') && !victory && !lost
              ? {
                  hearth: plans.hearth.cost,
                  rigging: plans.rigging.cost,
                  late: lateAid,
                  count: costs.count,
                }
              : undefined,
          receipts: actions.some((a) => a.key === 'count') ? river.receipts : undefined,
          calls: river.calls,
          heard,
          resolved: river.resolved,
          dilemma,
          bank: river.resolved ? bank : undefined,
          keeper: river.keeper,
          status: river.status,
          story: ending ? [...river.story, ...(done('night') ? [reports.night] : [])] : [],
          tow: river.supplies,
          school: river.school,
          pilot: river.pilot,
        }
      : undefined,
    launchBy: !sent.length ? 8 : undefined,
    pendingSupport:
      !!save.tide &&
      ((!!save.tide.night && save.tide.night.ash !== !!save.ash) ||
        bridges.length !== (save.bridges?.length ?? 0) ||
        JSON.stringify(save.tide.marks ?? {}) !== JSON.stringify(save.decisions ?? {}) ||
        JSON.stringify(flares) !== JSON.stringify(save.flares ?? [])),
    saved,
    opportunities: [
      'Tower before the Greywake landing · ' + costs.beacon,
      'Pilot by seat, tow or skiff' + (pilots ? '' : ' · mill first') + ' · ' + costs.skiff,
      'Book after the Greywake landing · ' + costs.ledger,
    ],
    forecast: {
      beats: [costs.survey, costs.signal, costs.grey, costs.mill, costs.count],
      budget,
      watch: [
        'Scout ' +
          costs.scout +
          ' · Pilot ' +
          costs.skiff +
          ' · Book ' +
          costs.ledger +
          ' · Tower ' +
          costs.beacon,
        alert ? 'Duplicate checked' : 'Check the names manually',
        block ? 'Watch requires a witness' : 'Clerk delegated',
      ].join(' · '),
    },
    budget,
    used,
    dispatched: effective.filter((k) => ['mill', 'grey', 'reed'].includes(k)),
    boats: 2 - effective.filter((k) => ['mill', 'grey', 'reed'].includes(k)).length,
    turns,
    ending,
    lost,
    actions,
    log: turns.map((k, i) =>
      late && i === turns.length - 1
        ? 'The tide cut off this order before it could finish.'
        : reports[k],
    ),
    report: flooded
      ? 'The current closed the dock before your first boat got through. Reach a landing by beat eight.'
      : used > budget
        ? 'Darkness falls before the count. Rewind or adjust the guild policies.'
        : lost
          ? reports[turns.at(-1)!]
          : undefined,
    watch:
      block || has(82) || c.tide64 === 0
        ? 'The Watch blocks unverified closure.'
        : 'The clerk can sign on dispatch alone.',
    duplicate:
      fresh && !river.resolved
        ? 'Listen for the seal in use today.'
        : alert
          ? 'The Tribunal matches both calls to district 72. Send one boat.'
          : done('survey') || done('scout')
            ? 'Old Reed and Greywake share a landing.'
            : 'Three distress calls. Only two boats.',
  };
}
const commandSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('choose'),
    key: z.string().max(24),
    value: z.int().min(0).max(2),
    boat: z.string().trim().min(1).max(28).optional(),
  }),
  z.object({
    type: z.literal('bridge'),
    key: z.int(),
    moves: z.array(z.int().min(0).max(5)).max(6),
  }),
  z.object({
    type: z.literal('rescue'),
    key: z.string().max(16),
    proof: z.array(z.int().min(0).max(5)).min(2).max(4).optional(),
  }),
]);
function available(done: number[]) {
  const guild = done.filter((id) => id >= 8).length;
  return decisions.filter((d) =>
    d.boss !== undefined ? done.includes(d.boss) : guild >= (d.threshold ?? 0),
  );
}
export function updateVoyage(save: Save, done: number[], input: unknown): Save {
  const result = commandSchema.safeParse(input);
  if (!result.success) throw new BadRequestException('Unknown campaign action.');
  const cmd = result.data;
  if (cmd.type === 'choose') {
    const event = available(done).find((d) => d.key === cmd.key);
    if (!event?.options[cmd.value]) throw new ForbiddenException('This choice is not available.');
    const boat = cmd.key === 'tide0' && cmd.boat ? cmd.boat : save.boat;
    if (save.choices?.[cmd.key] === cmd.value && boat === save.boat) return save;
    return {
      ...save,
      tide: undefined,
      boat,
      choices: { ...save.choices, [cmd.key]: cmd.value },
      turns: [],
    };
  }
  if (cmd.type === 'bridge') {
    const link = crossings.find(
      ({ a, b }) => bridgeId(a, b) === cmd.key && done.includes(a) && done.includes(b),
    );
    if (!link) throw new ForbiddenException('Both quests must be complete.');
    if (!link.challenge.accepts(cmd.moves))
      throw new BadRequestException(link.challenge.board.hint);
    return {
      ...save,
      tide: save.turns?.length ? snapshot(save) : undefined,
      bridges: [...new Set([...(save.bridges ?? []), cmd.key])],
    };
  }
  if (!complete(done)) throw new ForbiddenException('Finish all seven constellations first.');
  const turns = save.turns ?? [];
  if (cmd.key === 'reset') return { ...save, tide: undefined, turns: [] };
  if (cmd.key === 'rewind')
    return {
      ...save,
      tide: turns.length > 1 ? snapshot(save) : undefined,
      turns: turns.slice(0, -1),
    };
  const rescue = finalRescue(save);
  if (!rescue.actions.some((a) => a.key === cmd.key))
    throw new BadRequestException('That order is no longer available.');
  if (cmd.key === 'night') {
    const plan = rescue.river?.night;
    if (!plan || !cmd.proof || !simulateWatch(plan, cmd.proof).success)
      throw new BadRequestException(
        'The night watch is still at risk. Check each watch and the remaining supplies.',
      );
  }
  let order = cmd.key;
  const river = crossing(save);
  if (order === 'repair' || order === 'divert') {
    const work = rescueWork(river.marks, river.east, order === 'divert');
    const f = work.field;
    const proof = cmd.proof ?? [];
    if (
      proof.length !== work.proof.length ||
      (f.device === 'chimes'
        ? proof.some((n) => !Number.isInteger(n) || n < 0 || n > 3) ||
          ring(f.echo, proof).some((n, i) => n !== f.call[i])
        : work.proof.some((k, i) => proof[i] !== k))
    )
      throw new BadRequestException(
        order === 'repair'
          ? 'The line is still dead. Check the watch, the message length and today’s bank.'
          : 'The skiff is still drifting. Find the witness, get a bearing and intercept it on today’s bank.',
      );
  }
  if (order === 'close' && river.work) order = 'adrift';
  if (order === 'count') {
    if (!river.old) {
      if (cmd.proof?.length !== 2)
        throw new BadRequestException('Inspect both landing records first.');
      if (!river.manifest.every((i) => cmd.proof?.includes(i)))
        order =
          river.work && cmd.proof.includes(2) && !turns.includes('adrift') ? 'adrift' : 'mistake';
    }
  }
  const next = { ...save, tide: snapshot(save), turns: [...turns, order] };
  const ending = finalRescue(next).ending;
  if (ending) {
    next.ending = ending;
    next.endings = [
      ...new Set([...(save.endings ?? []), ...(save.ending ? [save.ending] : []), ending]),
    ];
  }
  return next;
}
export function snapshot(save: Save) {
  return (
    save.tide ?? {
      bridges: save.bridges ?? [],
      night: save.turns?.length ? undefined : { ash: !!save.ash },
      work: !save.turns?.length && save.decisions?.[73] !== undefined,
      marks: save.turns?.length ? undefined : { ...save.decisions },
      flares: save.flares ?? [],
      legacy: !!save.turns?.length,
    }
  );
}
const complete = (done: number[]) =>
  Array.from({ length: 104 }, (_, i) => i).every((i) => done.includes(i));
export function voyageView(save: Save, rows: RecordRow[]) {
  const done = rows.map((r) => r.quest);
  return {
    revision: save.revision ?? 0,
    boat: save.boat ?? 'Lantern',
    choices: save.choices ?? {},
    ending: save.ending,
    endings: save.endings ?? (save.ending ? [save.ending] : []),
    decisions: available(done).map((d) => ({
      ...d,
      partner: d.boss ? partnerCase(d.boss, save) : undefined,
      forecasts:
        d.boss || d.threshold === 80
          ? d.options.map(
              (_, value) =>
                finalRescue({
                  ...save,
                  tide: undefined,
                  turns: [],
                  choices: { ...save.choices, [d.key]: value },
                }).forecast,
            )
          : undefined,
    })),
    links: crossings
      .filter(({ a, b }) => done.includes(a) && done.includes(b))
      .map(({ a, b, challenge }) => {
        const key = bridgeId(a, b);
        return { a, b, key, cleared: save.bridges?.includes(key) ?? false, board: challenge.board };
      }),
    finale: complete(done) ? finalRescue(save) : undefined,
    records: Object.fromEntries(
      rows.flatMap(({ quest, evidence }) => (quest >= 8 && evidence ? [[quest, evidence]] : [])),
    ),
  };
}
