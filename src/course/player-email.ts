import { env } from '../config/env.config.js';
import { playerEmail } from './email-layout.js';

export function guildLetter(name: string) {
  return playerEmail({
    subject: 'Welcome to the Lantern Guild',
    preview: 'Find the first of six new constellations in your Atlas.',
    art: 'atlas',
    label: 'Membership active',
    heading: 'Welcome to the Lantern Guild',
    paragraphs: [
      `${name}, you have 96 quests to explore across six new constellations.`,
      'In the Inference Atlas, clear a gateway marked △ to open its constellation. If you’ve already cleared one, step straight in.',
    ],
    action: 'Open the Atlas',
    url: new URL('/', env.SITE_URL).href,
    note: 'At 104 stars, you’ll take two boats into the storm. The choices you make along the river will shape that rescue.',
  });
}

const endings = new Map([
  ['The last shift', 'The mill pilot reaches the tower. The lamps burn all night.'],
  [
    'The light on shore',
    'Mara’s mother takes the last watch on shore. This time she rings the bell herself.',
  ],
  [
    'Eight lights at dawn',
    'Mara reads the names. Senn’s pupils answer from the tower. All eight lights hold until dawn.',
  ],
]);

export function completionLetter(name: string, firstEnding?: string) {
  const ending = endings.get(firstEnding ?? '');
  return playerEmail({
    subject: 'Your first rescue is in the logbook',
    preview: 'All 104 stars are yours. Your first ending is safe in the logbook.',
    art: 'seal',
    label: 'First rescue · 104 stars',
    heading: firstEnding && ending ? firstEnding : 'Rescue recorded',
    paragraphs: [
      ending || 'Your crew’s first crossing is in the logbook.',
      `That’s one of three endings, ${name}. Change a plan upstream and try the rescue again. You’ll keep your stars and every ending you’ve found.`,
    ],
    action: 'Return to the river',
    url: new URL('/', env.SITE_URL).href,
    note: 'Which decision stayed with you? Reply to tell us what happened on your crossing.',
  });
}

export function recoveryLetter(url: URL) {
  return playerEmail({
    subject: 'Reset your Rune & Reason password',
    preview: 'Your single-use link expires in 30 minutes.',
    label: 'Account security',
    heading: 'Reset your password',
    paragraphs: [
      'This link works once and expires in 30 minutes.',
      'Changing your password signs you out on all devices. You’ll keep your saved progress and guild access.',
    ],
    action: 'Choose a new password',
    url: url.href,
    note: 'Didn’t request a reset? You can ignore this email. Your password will stay the same.',
  });
}
