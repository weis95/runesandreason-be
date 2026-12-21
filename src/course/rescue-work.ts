import type { Chimes } from './chimes.js';

type Work = {
  title: string;
  task: string;
  field: Chimes | { device: 'tow'; slots: 3; bank: string } | { device: 'relay'; slots: 4 };
  key: 'repair' | 'divert';
  proof: number[];
};

// Nothing from a later replay is consulted once a boat leaves.
export function rescueWork(marks: Record<string, number>, east: boolean, empty: boolean): Work {
  const bank = east ? 'east' : 'west';
  if (empty) {
    const teacher = marks[58] === 1;
    const family = marks[88] === 1;
    return {
      key: 'divert',
      title: 'An empty boat',
      task:
        'The boat comes back with a booking slip and no passengers. ' +
        (teacher
          ? 'Senn recognizes the shoe you saved. Pick him up at school.'
          : 'Mara kept the scarf you found. Pick her up at the mill.') +
        (family
          ? ' The East family saw the boat drift. Get their bearing next.'
          : ' The bench has the boat’s last bearing. Ask the judge next.') +
        ' Intercept the boat on the ' +
        bank +
        ' bank before it drifts past the bend.',
      field: { device: 'tow', slots: 3, bank },
      // The witness fixes the launch point. The sighting predicts the current.
      proof: [teacher ? 0 : 3, family ? 5 : 2, (east ? 4 : 1) - Number(teacher) + Number(family)],
    };
  }
  const high = marks[28] === 1;
  const short = marks[43] === 1;
  const clue =
    (high
      ? 'Senn followed the sixth set of tracks uphill. Use the high watch.'
      : 'Mara held the original book. Use her dock watch.') +
    (short ? ' The Keeper left one short flash.' : ' The pilot kept the full tide warning.');
  if (marks[73] === 1) {
    const echo = marks[96] === 1 ? 2 : 1;
    const call = [high ? 3 : 1, short ? 1 : 2, east ? 2 : 3, 0];
    const proof: number[] = [];
    for (const note of call) proof.push((note - (proof.at(-1) ?? echo) + 4) % 4);
    return {
      key: 'repair',
      title: 'Silence the mill bell',
      task:
        'Senn asked for a recount. Sound the watch, warning and ' +
        bank +
        ' landing, then cancel the echo. ' +
        clue +
        (echo === 2
          ? ' The family’s copy left two beats in the tower.'
          : ' The steward’s receipt left a single beat.'),
      field: { device: 'chimes', slots: 4, echo, call },
      proof,
    };
  }
  return {
    key: 'repair',
    title: 'The drowned relay',
    task:
      'The night crew stayed with the Warden. Carry the signal yourself. Collect the watch report, encode it, stop at the ' +
      bank +
      ' landing and get the echo from the other watch. ' +
      clue,
    field: { device: 'relay', slots: 4 },
    proof: [high ? 3 : 0, short ? 5 : 1, east ? 2 : 4, high ? 0 : 3],
  };
}
