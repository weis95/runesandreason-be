import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';

import { invoiceLetter } from './invoice-email.js';

const support = 'support@runeandreason.com';

function completionLetter(name: string) {
  const text = [
    `Well earned, ${name}.`,
    'You began beside the black water, with a ferryman waiting and an oracle whose word needed checking. Now every rune in all seven constellations bears your mark. Congratulations on completing Rune & Reason.',
    'Along the way you learned to trace an answer to its sources, judge the evidence a model receives, and decide when to trust its verdict. Those skills are yours to carry beyond the observatory.',
    'Before you hang up your lantern, we would love to hear from you. Which quest made something click? Where did the trail grow hard to follow?',
    `Reply to this email or write to ${support}. We read your feedback as we shape the next quests.`,
    'Until our paths cross again,\nThe Lantern Guild at Rune & Reason',
  ].join('\n\n');
  return { subject: 'All seven constellations bear your mark', text };
}

const emblem = readFileSync(new URL('./guild-lantern.png', import.meta.url)).toString('base64');

function guildLetter(name: string) {
  const subject = 'A lantern has been lit for you';
  const lines = [
    `Welcome to the Lantern Guild, ${name}.`,
    'There’s a hook beside the observatory door where the keeper hangs a lantern for each traveler. Tonight, one of them is yours.',
    'Thank you for joining us. Six guild constellations now lie within reach. In the Atlas, look for a rune marked with a triangle. Clear its quest to open the road it guards.',
    'When you reach the Echo Library, ask the archivist which page the oracle actually read. Even a prophecy ought to have a source.',
  ];
  const url = new URL('/', env.SITE_URL).href;
  const signoff = 'The Lantern Keeper, Rune & Reason';
  const escape = (value: string) =>
    value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  return {
    subject,
    text: [...lines, 'Return to the Atlas: ' + url, signoff, support].join('\n\n'),
    html: `<div style="background:#131819;color:#eee8db;padding:24px;font:16px/1.6 Georgia,serif"><div style="max-width:500px;margin:auto">
      <div align="center" style="text-align:center"><img src="cid:guild-lantern" width="104" height="104" alt="The golden lantern seal of the guild" /></div>
      <h1 style="font-size:28px;color:#edcc90">${subject}</h1>
      ${lines.map((line) => '<p>' + escape(line) + '</p>').join('')}
      <p align="center" style="text-align:center"><a style="display:inline-block;background:#dfbd82;color:#211a11;padding:11px 20px;text-decoration:none" href="${escape(url)}">Return to the Atlas</a></p>
      <p align="center" style="text-align:center">${signoff}<br/><a style="color:#dfbd82" href="mailto:${support}">${support}</a></p></div></div>`,
    attachments: [{ filename: 'guild-lantern.png', content: emblem, content_id: 'guild-lantern' }],
  };
}

@Injectable()
export class CompletionMailer {
  private timer?: NodeJS.Timeout;
  private stopped = false;
  private readonly log = new Logger('CompletionMailer');

  constructor(private readonly store: CourseStore) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.deliverNext().catch(() => this.log.error('Could not process course email queues.'));
    }, 10000).unref();
  }

  onModuleDestroy() {
    this.stopped = true;
    clearInterval(this.timer);
  }

  async deliverNext() {
    if (!env.RESEND_API_KEY || !env.RECOVERY_FROM || this.stopped) return;
    await this.deliver('guild_welcomes');
    if (!this.stopped) await this.deliver('completion_emails');
    if (!this.stopped) await this.deliver('guild_invoice_emails');
  }

  private async deliver(queue: 'guild_welcomes' | 'completion_emails' | 'guild_invoice_emails') {
    const now = Date.now();
    const invoice = queue === 'guild_invoice_emails';
    const key = invoice ? 'invoice' : 'learner';
    // Reserve the delivery across workers and allow recovery if this process stops.
    const job = this.store.db
      .prepare(
        `UPDATE ${queue} SET retry_at=?
      WHERE ${key}=(SELECT ${key} FROM ${queue} WHERE sent_at IS NULL AND retry_at<=?
        ORDER BY retry_at, rowid LIMIT 1) RETURNING *`,
      )
      .get(now + 60000, now);
    if (!job) return;
    const id = String(job[key]);
    const learner = invoice ? undefined : this.store.byId(id);
    if (!invoice && !learner) return;
    try {
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key':
            (invoice
              ? 'guild-invoice/'
              : queue === 'guild_welcomes'
                ? 'guild-welcome/'
                : 'course-completion/') + id,
        },
        body: JSON.stringify({
          from: env.RECOVERY_FROM,
          to: invoice ? String(job.recipient) : learner!.email,
          reply_to: support,
          ...(invoice
            ? invoiceLetter(id, String(job.number), String(job.pdf), emblem)
            : queue === 'guild_welcomes'
              ? guildLetter(learner!.name)
              : completionLetter(learner!.name)),
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!result.ok) throw new Error('Delivery rejected');
    } catch {
      this.log.warn('Course email delivery failed. A retry is scheduled.');
      if (!this.stopped)
        this.store.db
          .prepare(`UPDATE ${queue} SET retry_at=? WHERE ${key}=? AND sent_at IS NULL`)
          .run(Date.now() + 300000, id);
      return;
    }
    if (!this.stopped)
      this.store.db
        .prepare(
          `UPDATE ${queue} SET sent_at=? ${invoice ? ',recipient=NULL,number=NULL,pdf=NULL' : ''} WHERE ${key}=?`,
        )
        .run(Date.now(), id);
  }
}
