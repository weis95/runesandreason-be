import { expect, it } from 'vitest';
import { invoiceLetter } from './invoice-email.js';
import { completionLetter, guildLetter, recoveryLetter } from './player-email.js';

const invoice = 'https://pay.stripe.com/invoice/sample/pdf?one=1&two=2';
const reset = new URL('https://example.test/recover#sample-token');

it.each([
  ['welcome', guildLetter('River')],
  ['rescue', completionLetter('River', 'The last shift')],
  ['recovery', recoveryLetter(reset)],
  ['invoice', invoiceLetter('in_test', 'TEST-001', invoice)],
] as const)('renders %s with one main action, a text alternative and embedded art', (_, mail) => {
  expect(mail.html).toContain('max-width:552px');
  expect(mail.html.match(/<h1 /g)).toHaveLength(1);
  const links = Array.from(mail.html.matchAll(/<a href="([^"]+)"/g), (match) => match[1]);
  expect(links).toHaveLength(2);
  expect(links[1]).toBe('mailto:support@runeandreason.com');
  expect(mail.text).toContain(links[0].replaceAll('&amp;', '&'));
  expect(mail.html).not.toContain('<img src="http');
  const ids = mail.attachments.flatMap((a) => ('content_id' in a ? [a.content_id] : []));
  expect(ids).toEqual(Array.from(mail.html.matchAll(/src="cid:([^"]+)"/g), (match) => match[1]));
  expect(ids).toContain('brand-rune');
});

it('keeps the recovery token out of visible copy, subject and preview', () => {
  const { subject, html, text } = recoveryLetter(reset);
  expect(text).toContain(reset.href);
  expect(html).toContain(`href="${reset.href}"`);
  expect(subject + html.replace(`href="${reset.href}"`, '')).not.toContain('sample-token');
  for (const body of [html, text]) {
    expect(body).toContain('30 minutes');
    expect(body).toContain('all devices');
    expect(body).toContain('ignore this email');
  }
});

it('escapes names, invoice numbers and signed URLs without changing the PDF location', () => {
  const unsafe = '<a href="https://example.test/">A & B</a>';
  const bill = invoiceLetter('in_test', unsafe, invoice);
  for (const mail of [guildLetter(unsafe), completionLetter(unsafe), bill]) {
    expect(mail.html).not.toContain(unsafe);
    expect(mail.html).toContain('A &amp; B&lt;/a&gt;');
    expect(mail.text).toContain(unsafe);
  }
  expect(bill.html).toContain('one=1&amp;two=2');
  expect(bill.attachments).toContainEqual({ filename: 'Lantern-Guild-in_test.pdf', path: invoice });
});

it.each([
  ['The light on shore', 'Mara’s mother'],
  ['The last shift', 'mill pilot'],
  ['Eight lights at dawn', 'Senn’s pupils'],
])('recalls the recorded outcome for %s in both versions', (title, detail) => {
  const mail = completionLetter('River', title);
  for (const body of [mail.html, mail.text]) {
    expect(body).toContain(title);
    expect(body).toContain(detail);
    expect(body).toContain('three endings');
  }
});

it('does not tell a player they earned a specific ending when it is missing', () => {
  const mail = completionLetter('River');
  expect(mail.text).toContain('Rescue recorded');
  expect(mail.html).not.toContain('undefined');
});
