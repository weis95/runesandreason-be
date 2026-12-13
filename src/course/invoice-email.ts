import { z } from 'zod';
import type { CourseStore } from './course.store.js';

const guildMetadata = z.object({
  metadata: z.object({ laerred_product: z.literal('lantern-guild'), learner: z.string().min(1) }),
});
const paidInvoice = z.object({
  id: z.string().regex(/^in_[a-zA-Z0-9_]+$/),
  status: z.literal('paid'),
  currency: z.literal('eur'),
  amount_paid: z.literal(2900),
  number: z.string().min(1),
  customer_email: z.email(),
  invoice_pdf: z.url({ protocol: /^https$/, hostname: /^(?:[a-z0-9-]+\.)*stripe\.com$/i }),
});

export function queuePaidInvoice(store: CourseStore, object: unknown) {
  const match = guildMetadata.safeParse(object);
  if (!match.success || !store.byId(match.data.metadata.learner)) return;
  const invoice = paidInvoice.parse(object);
  store.db
    .prepare(
      'INSERT OR IGNORE INTO guild_invoice_emails(invoice,recipient,number,pdf) VALUES(?,?,?,?)',
    )
    .run(invoice.id, invoice.customer_email, invoice.number, invoice.invoice_pdf);
}

export function invoiceLetter(id: string, number: string, pdf: string, emblem: string) {
  const subject = 'Your Lantern Guild invoice · €29.00 paid';
  const safeNumber = number
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  const href = new URL(pdf).href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  return {
    subject,
    text: [
      subject,
      'Invoice ' + number,
      'Your payment for Lantern Guild membership is complete. A copy of your paid invoice is attached.',
      'Download your invoice: ' + pdf,
      'Rune & Reason · support@runeandreason.com',
    ].join('\n\n'),
    html: `<div style="background:#131819;color:#eee8db;padding:24px;text-align:center;font:16px/1.6 Georgia,serif"><img src="cid:guild-lantern" alt="Lantern Guild seal" width="72" height="72"><h1 style="color:#edcc90;font-size:26px">Your Lantern Guild invoice</h1><p>€29.00 paid · Invoice ${safeNumber}</p><p>Your guild membership payment is complete. A copy of your paid invoice is attached for your records.</p><p><a style="display:inline-block;background:#dfbd82;color:#211a11;padding:11px 20px" href="${href}">Download paid invoice</a></p><p>Rune &amp; Reason<br><a style="color:#dfbd82" href="mailto:support@runeandreason.com">support@runeandreason.com</a></p></div>`,
    attachments: [
      { filename: 'guild-lantern.png', content: emblem, content_id: 'guild-lantern' },
      { filename: id + '.pdf', path: pdf },
    ],
  };
}
