import { env } from '../config/env.config.js';
import { playerEmail } from './email-layout.js';

// Each reminder needs a live watch. Rotation never repeats the last template.
const templates: ((
  name: string,
  count: number,
  embers: number,
) => {
  subject: string;
  preview: string;
  heading: string;
  paragraphs: string[];
})[] = [
  (name, count) => ({
    subject: `Your ${count}-day watch ends at midnight`,
    preview: 'One quest or today’s omen keeps it lit.',
    heading: `${count} nights on watch`,
    paragraphs: [
      `${name}, your lantern has burned for ${count} days in a row.`,
      'One quest or one answer to today’s omen keeps it lit until tomorrow.',
    ],
  }),
  (name, count) => ({
    subject: 'Mara is waiting at the crossing',
    preview: `Your ${count}-day watch is still burning.`,
    heading: 'The river is quiet tonight',
    paragraphs: [
      `${name}, the crew is ready when you are.`,
      `Your watch stands at ${count} days. A single quest keeps it going.`,
    ],
  }),
  (name, count) => ({
    subject: 'Today’s omen is unanswered',
    preview: 'It takes under a minute and keeps your watch.',
    heading: 'An omen waits in the Atlas',
    paragraphs: [
      `${name}, today’s omen asks about a skill you have already mastered.`,
      `Answering it keeps your ${count}-day watch and brings that skill back to mind.`,
    ],
  }),
  (name, count, embers) => ({
    subject: embers ? `Your watch is safe, ${name}` : `No embers left for your watch`,
    preview: embers
      ? `${embers} banked ${embers === 1 ? 'ember' : 'embers'} would cover a missed day.`
      : 'Tonight decides whether it continues.',
    heading: embers ? 'Embers banked' : 'The last ember is spent',
    paragraphs: embers
      ? [
          `You have ${embers} banked ${embers === 1 ? 'ember' : 'embers'}. If today slips by, your ${count}-day watch survives.`,
          'Play today anyway and keep the embers for a harder day. Gold marks rekindle spent embers.',
        ]
      : [
          `Your ${count}-day watch has no embers left to cover a missed day.`,
          'One quest or today’s omen keeps it lit. A gold mark rekindles an ember.',
        ],
  }),
];
const templateCount = templates.length;

export function nextTemplate(last: number | undefined, seed: number) {
  const pick = seed % (templateCount - (last === undefined ? 0 : 1));
  return last !== undefined && pick >= last ? pick + 1 : pick;
}

function unsubscribeUrl(learner: string, stop: string) {
  const url = new URL('/api/course/reminders/stop', env.SITE_URL);
  url.searchParams.set('learner', learner);
  url.searchParams.set('token', stop);
  return url.href;
}

export function watchLetter(
  learner: string,
  stop: string,
  name: string,
  template: number,
  count: number,
  embers: number,
  returned = 0,
) {
  const copy = templates[template % templateCount](name, count, embers);
  // A familiar waiting at home rides along in the same email, never in a separate one.
  if (returned > 0)
    copy.paragraphs = [
      ...copy.paragraphs,
      returned === 1
        ? 'Your familiar is back from its errand with a report for you.'
        : `${returned} familiars are back from their errands with reports for you.`,
    ];
  return playerEmail({
    ...copy,
    art: 'seal',
    label: 'Daily watch · ' + count + (count === 1 ? ' day' : ' days'),
    action: 'Keep the watch',
    url: new URL('/', env.SITE_URL).href,
    note: 'You get at most one reminder a day, only while a watch is lit.',
    unsubscribe: unsubscribeUrl(learner, stop),
  });
}
