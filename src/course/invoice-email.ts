import { z } from 'zod';
import type { CourseStore } from './course.store.js';
import { playerEmail } from './email-layout.js';

const guildMetadata = z.object({
  metadata: z.object({ laerred_product: z.literal('lantern-guild'), learner: z.string().min(1) }),
});
const paidInvoice = z.object({
  id: z.string().regex(/^in_[a-zA-Z0-9_]+$/),
  status: z.literal('paid'),
  currency: z.literal('eur'),
  amount_paid: z.literal(2900),
  status_transitions: z
    .object({ paid_at: z.number().int().positive().max(253402300799).nullish() })
    .nullish(),
  number: z.string().min(1),
  customer_email: z.email(),
  invoice_pdf: z.url({ protocol: /^https$/, hostname: /^(?:[a-z0-9-]+\.)*stripe\.com$/i }),
});

export async function queuePaidInvoice(store: CourseStore, object: unknown, eventTime?: number) {
  const match = guildMetadata.safeParse(object);
  if (!match.success || !(await store.byId(match.data.metadata.learner))) return;
  const invoice = paidInvoice.parse(object);
  await store.db.transaction(async (db) => {
    await store.recordPayment(
      match.data.metadata.learner,
      invoice.amount_paid,
      invoice.status_transitions?.paid_at,
      eventTime,
      db,
    );
    await db.run(
      'INSERT INTO guild_invoice_emails(invoice,recipient,number,pdf) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      invoice.id,
      invoice.customer_email,
      invoice.number,
      invoice.invoice_pdf,
    );
  });
}

export function invoiceLetter(id: string, number: string, pdf: string) {
  return playerEmail({
    subject: 'Your Lantern Guild invoice · €29.00 paid',
    preview: 'Paid in full. Your invoice is attached.',
    label: 'Lantern Guild',
    heading: 'Payment received',
    invoice: {
      rows: [
        ['Invoice number', number],
        ['Amount paid', '€29.00'],
        ['Balance', '€0.00'],
      ],
      filename: 'Lantern-Guild-' + (/^[a-zA-Z0-9-]{1,60}$/.test(number) ? number : id) + '.pdf',
    },
    paragraphs: ['Lantern Guild membership is a one-time payment with no renewal.'],
    action: 'Download invoice (PDF)',
    url: new URL(pdf).href,
    note: 'The “Amount due” on the attached invoice is the €29.00 you already paid.',
  });
}
