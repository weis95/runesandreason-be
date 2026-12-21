import type { Trail } from './consequences.js';

import type { Crisis } from './incident.js';
const districts = [
  ['Ember Forge', 'Senn', 'The mirror keeps calling every quiet voice a boatman.'],
  ['Whisper Vault', 'Iris', 'Only a fragment of the warning came through the snow.'],
  ['Echo Library', 'Mara', 'A receipt bears my mother’s name. I need someone who saw her.'],
  ['Iron Spire', 'Orren', 'Both bells ring at once. I have one free crew.'],
  ['Ash Tribunal', 'Ren', 'A clerk has marked me home. I am still in the rain.'],
  ['Obsidian Watch', 'Mara', 'The bone scribe has its orders. Who can still stop it?'],
];
export function region(id: number) {
  return id < 14 ? id - 8 : Math.floor((id - 14) / 15);
}
export const stakes: Record<number, [string, string]> = {
  15: [
    'The dock can verify the count. The pupils must wait.',
    'Senn can verify a name. The dock has only totals.',
  ],
  19: [
    'The dock gets a second opinion. The ridge is on its own.',
    'Senn can check an error. The mill must trust the first reading.',
  ],
  25: [
    'The dock can test both mirrors. The school has no fallback.',
    'Senn can compare old readings. The dock has one mirror left.',
  ],
  36: [
    'The dock goes quiet. Senn waits for word.',
    'The school closes. The pilot has not heard the warning.',
  ],
  42: [
    'The mill can read the flag. The ridge uses sound.',
    'The ridge gets the chart. The mill signal is unclear.',
  ],
  53: [
    'Mara can identify a missing name. The school must trust the register.',
    'The pupils get a witness. Mara keeps looking.',
  ],
  56: [
    'Mara has three witnesses. The court on the ridge gets copies.',
    'The ridge can verify each source. Mara has copies alone.',
  ],
  68: [
    'The mill handles a second call. The school waits in line.',
    'Senn can signal again. Dock crews must share a lamp.',
  ],
  76: [
    'The mill can grant an appeal. The ridge loses a clerk.',
    'The ridge hears the ruling. A family waits at the mill.',
  ],
  78: [
    'The clerk checks the pilot’s account. Senn returns to class.',
    'Senn gives a second account. The pilot sails without a check.',
  ],
  86: [
    'The dock has an independent judge. Senn hears cases alone.',
    'The hill court can test its rulings. The dock waits.',
  ],
  32: [
    'The pilot confirms Mara took the oars. The school hears a rumor.',
    'Senn names the pilot. Mara lacks the dock report.',
  ],
  33: [
    'The west lookout hears the hull. Senn must rely on the bell.',
    'Senn can hear the other voices. The mill shares a horn.',
  ],
  37: [
    'The mill order survives. The ridge warning stays buried.',
    'The ridge warning comes first. The pilot has to reread the scroll.',
  ],
  8: [
    'The mill can call by voice. The school still needs a runner.',
    'The pupils can call by voice. The dock uses the old bell.',
  ],
  14: [
    'The lookout tests “west” before dark. The ridge must guess.',
    'The school gets the new page. The mill still predicts “east”.',
  ],
  18: [
    'The ice crews can testify. The upper dialect waits.',
    'The upland callers reach a teacher. The ice crews go unheard.',
  ],
  20: [
    'A spare works at the mill. New accents go untested.',
    'The pupils train one more night. There is no spare for a breakdown.',
  ],
  21: [
    'The men keep their place. One child must repeat her name.',
    'A child gets through. A retired pilot must walk to the office.',
  ],
  24: [
    'A teacher catches a bad toll. Senn repeats a winter name.',
    'Senn gets his translator. The mill must double-check fares by hand.',
  ],
  28: [
    'The village book stays open. Remote cries wait.',
    'The witness leaves. Rebuild the test from fresh reports.',
  ],
  9: [
    'The quay lights up. The school relies on a hand bell.',
    'The school replies by lamp. The dock is dark.',
  ],
  29: [
    'The pilot marks both names. The school only has the new one.',
    'The children read the old name. The pilot has an outdated map.',
  ],
  35: [
    'The pilot turns west. The lookout keeps signaling east.',
    'The lookout turns west. The pilot has to wait for the next flash.',
  ],
  38: [
    'The mill hears the whole order. The school waits for a shorter version.',
    'The school can relay the exception. The mill sends a runner.',
  ],
  41: [
    'The mill’s next warning skips four stamps. The ridge starts cold.',
    'The ridge gets a fast reply. The west clerk rewrites the opening.',
  ],
  43: [
    'The pilot can wait out the tide. The tower has no reply slot.',
    'The tower can answer. The pilot needs a shorter command.',
  ],
  10: [
    'The clerk opens the district law. Senn waits outside.',
    'Senn reads the annex. The clerk has to rely on a copy.',
  ],
  44: [
    'The boat stops in the flood. The school cannot confirm the ban.',
    'The school flies a red flag. The ferry must watch for it.',
  ],
  50: [
    'The mill finds a footnote. A ridge call waits.',
    'A child gets an answer. One footnote remains unread.',
  ],
  52: [
    'The mill gains an eyewitness. The school defers its ruling.',
    'A teacher names the child. The mill gate stays closed.',
  ],
  58: [
    'The clerk can remove old copies. The shore has no witness.',
    'A witness guards the shore. Only testimony can reopen the case.',
  ],
  11: [
    'The queue moves. The ridge has no standby clerk.',
    'The ridge has a standby clerk. Market calls pile up.',
  ],
  61: [
    'The pilot gets a private slot. The school waits for a batch.',
    'The pupils hear the warning. The pilot waits for a batch.',
  ],
  63: [
    'The mill retains context. A new caller hears silence.',
    'A ridge caller gets a seat. The oldest message drops out.',
  ],
  64: [
    'The exception survives. The class roll must be abbreviated.',
    'The last pupil’s name survives. The pilot asks for the exception.',
  ],
  73: [
    'Two workers share the rush. The ridge stays dark.',
    'The line can be repaired. One worker must handle every call.',
  ],
  12: [
    'The dock hears a rescue bell. The hill hears nothing.',
    'The hill sees a torch. The dock sends another call.',
  ],
  74: [
    'Mara reaches the wharf. Senn misses his crossing.',
    'Senn reaches the school. Mara stays behind the gate.',
  ],
  77: [
    'The dock can calibrate its bell. The ridge still has ten observations.',
    'Senn gains a full sample. The dock estimates by hand.',
  ],
  83: [
    'The dock can hear more names. The school closes early.',
    'The school hears every pupil. The dock leaves a line outside.',
  ],
  85: [
    'The clerk corrects a duplicate. The pupils must wait.',
    'The pupils get a hearing. A duplicate stays on the desk.',
  ],
  88: [
    'Two judges stay. Remote families must travel.',
    'The court goes on the road. Fewer clerks can hear appeals.',
  ],
  13: [
    'A clerk reads the dock register. Senn must visit in person.',
    'Senn verifies a name. The dock clerk has no copy.',
  ],
  95: [
    'Mara can prove a household returned. The school has totals only.',
    'Senn can verify a pupil. Mara must challenge a count in person.',
  ],
  99: [
    'The landing can count arrivals. The pilot returns in fog.',
    'The pilot sees the bend. The dock counts by hand.',
  ],
  100: [
    'Mara can challenge a payment. Senn needs a courier.',
    'The school can verify receipts. The harbor sends a runner.',
  ],
};
export function balance(trail: Trail, r: number, omit = -1) {
  const count: [number, number] = [0, 0];
  for (const [key, value] of Object.entries(trail.decisions ?? {})) {
    if (Number(key) !== omit && region(Number(key)) === r && (value === 0 || value === 1))
      count[value]++;
  }
  return count;
}
export function crisis(id: number, trail: Trail): Crisis {
  const r = region(id),
    [guild, speaker, news] = districts[r],
    count = balance(trail, r, id);
  const delta = count[0] - count[1];
  const urgent = Math.abs(delta) >= 2 ? Number(delta > 0) : undefined;
  const people: [string, string] = ['Mill', 'Ridge'];
  const last = trail.letters?.[r];
  return {
    guild,
    speaker,
    people,
    count,
    news: last ?? news,
    urgent,
    debt:
      urgent === undefined
        ? undefined
        : people[urgent] +
          ' is two or more favors behind. Its missing crew changes the boss fight and the final tide.',
  };
}
