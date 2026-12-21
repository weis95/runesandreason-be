import type { Trail } from './consequences.js';
// The same object turns up before and after the siege. Read the marks saved
// with the played scene so old accounts without evidence get no invented past.
const letters = [
  {
    speaker: 'Senn',
    object: 'A cracked horn',
    first: [
      '“We heard your dock watch through the floorboards. My pupils learned the call by heart.”',
      '“You let the children speak into the glass. They took turns saying their own names.”',
    ],
    last: [
      '“Mara kept the book open. If the tower falls, look for her at the dock.”',
      '“Six sets of tracks. I’ll take the horn uphill and call from there.”',
    ],
  },
  {
    speaker: 'Iris',
    object: 'A torn pennant',
    first: [
      '“I could see your lamp on the quay. We finished the lesson by touch.”',
      '“You left us the lamp. I held the last spelling against the light.”',
    ],
    last: [
      '“I sewed the tide warning into the hem. There’s enough cloth for the whole line.”',
      '“One short flash. That’s all I could send before we turned the school boat.”',
    ],
  },
  {
    speaker: 'Mara',
    object: 'A river stone',
    first: [
      '“The clerk used your pass to look up my mother. Under occupation he wrote missing.”',
      '“Senn used your pass to open the annex. Someone had pressed a flower against her name.”',
    ],
    last: [
      '“That scarf was hers. If you need a witness I’ll be at the mill.”',
      '“Senn took the little shoe back to school. He can tell you who wore it.”',
    ],
  },
  {
    speaker: 'Orren',
    object: 'A bent key',
    first: [
      '“You kept a worker at the market. He answered before I finished calling.”',
      '“You kept a spare worker uphill. I spent the wait learning my daughter’s song.”',
    ],
    last: [
      '“I stopped the bell. If the wire goes under, carry the message by boat.”',
      '“The school is counting again. When two bells ring together, follow the live wire.”',
    ],
  },
  {
    speaker: 'Ren',
    object: 'A brass lantern',
    first: [
      '“That dock bell carried all the way to my cell. I thought they were coming for me.”',
      '“I saw the search party on the hill. For the first time I knew they’d heard us.”',
    ],
    last: [
      '“The East family stayed in court. The judge marked where their boat went.”',
      '“I walked the East family home. Their lantern still marks the bend.”',
    ],
  },
  {
    speaker: 'Mara',
    object: 'A wax seal',
    first: [
      '“Your clerk let me see the harbor book. Mother was listed twice.”',
      '“Senn read the sealed copy at school. The last line was in Mother’s hand.”',
    ],
    last: [
      '“I’ve tied the rope around my wrist. No one rings until I see her.”',
      '“Orren has the book. I can put both hands on the oars.”',
    ],
  },
] as const;

export function keepsakeFor(id: number, trail: Trail, mark: number) {
  const guild = Math.floor((id - 14) / 15),
    offset = (id - 14) % 15;
  if (guild < 0 || guild >= letters.length || (offset !== 6 && offset !== 14)) return undefined;
  const { speaker, object, first, last } = letters[guild];
  const early = trail.decisions?.[8 + guild];
  const lines = [
    ...(early === undefined ? [] : [first[early]]),
    ...(offset === 14 ? [last[mark]] : []),
  ];
  return lines.length ? { guild, speaker, object, lines, night: offset === 14 } : undefined;
}
