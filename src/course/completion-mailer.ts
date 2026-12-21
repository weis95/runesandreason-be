import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';

import { invoiceLetter } from './invoice-email.js';

const support = 'support@runeandreason.com';

function completionLetter(name: string, firstEnding?: string) {
  const text = [
    `Well earned, ${name}.`,
    'Mara first caught your sleeve when a bell told the ferryman it was safe to row. You questioned that signal, earned all 104 stars and brought the rescue to an end.',
    firstEnding ? `Your first ending was “${firstEnding}”.` : 'Your first ending is recorded.',
    'Which piece of evidence changed your mind? Reply and tell us about the moment you trusted a witness over the oracle, or a puzzle that left you lost.',
    'There are three endings to find. Change a plan or replay a quest to see what the crew can do differently. You keep your stars and recorded endings.',
    `Return to the river at ${new URL('/', env.SITE_URL).href}`,
    'The Lantern Guild at Rune & Reason\n' + support,
  ].join('\n\n');
  return { subject: 'Your first rescue is in the logbook', text };
}

const emblem = readFileSync(new URL('./guild-lantern.png', import.meta.url)).toString('base64');

function guildLetter(name: string) {
  const subject = 'Welcome to the Lantern Guild';
  const lines = [
    `Welcome to the Lantern Guild, ${name}.`,
    'Your membership opens 96 quests across six constellations. In the Inference Atlas, clear a gateway marked with a triangle to enter its constellation. Gateways you already cleared count too.',
    'Name your boat and choose a keeper. Across the river, six bosses and six cases that connect the constellations await you. Check your field journal to see what your decisions changed.',
    'When you have earned all 104 stars, take two boats into the final storm. What you did upstream will shape the rescue.',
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
    text: [...lines, 'Return to the Atlas at ' + url, signoff, support].join('\n\n'),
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
    // Tests exercise queue delivery explicitly with a mocked transport.
    if (env.NODE_ENV === 'test') return;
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
    if (env.ADMIN_ALERT_EMAIL) await this.deliverOwnerAlert(env.ADMIN_ALERT_EMAIL);
    if (!this.stopped) await this.deliver('guild_welcomes');
    if (!this.stopped) await this.deliver('completion_emails');
    if (!this.stopped) await this.deliver('guild_invoice_emails');
  }

  private async deliverOwnerAlert(to: string) {
    const now = Date.now();
    const job = await this.store.db.get(
      `UPDATE owner_audit SET retry_at=$1
      WHERE id=(SELECT id FROM owner_audit WHERE retry_at<=$2 AND sent_at IS NULL
      ORDER BY retry_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING id,event,occurred_at`,
      now + 60000,
      now,
    );
    if (!job) return;
    const event =
      job.event === 'reset'
        ? 'Owner passkey reset'
        : job.event === 'registration'
          ? 'Owner passkey registered and console unlocked'
          : 'Owner console unlocked';
    const text = [
      event + ' on ' + new URL(env.SITE_URL).hostname + '.',
      new Date(Number(job.occurred_at)).toUTCString(),
      'If this was you, no action is needed.',
      'If you do not recognize this activity, secure your hosting account and run pnpm admin:reset in a trusted backend terminal to revoke owner access. Never share a setup link.',
    ].join('\n\n');
    try {
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key': 'owner-alert/' + String(job.id),
        },
        body: JSON.stringify({
          from: env.RECOVERY_FROM,
          to,
          subject: 'Rune & Reason security · ' + event,
          text,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!result.ok) throw new Error('Delivery rejected');
    } catch {
      this.log.warn('Owner security alert failed. A retry is scheduled.');
      if (!this.stopped)
        await this.store.db.run(
          'UPDATE owner_audit SET retry_at=$1 WHERE id=$2 AND sent_at IS NULL',
          Date.now() + 60000,
          job.id,
        );
      return;
    }
    if (!this.stopped)
      await this.store.db.run(
        'UPDATE owner_audit SET sent_at=$1, retry_at=NULL WHERE id=$2',
        Date.now(),
        job.id,
      );
  }

  private async deliver(queue: 'guild_welcomes' | 'completion_emails' | 'guild_invoice_emails') {
    const now = Date.now();
    const invoice = queue === 'guild_invoice_emails';
    const key = invoice ? 'invoice' : 'learner';
    // Reserve the delivery across workers and allow recovery if this process stops.
    const job = await this.store.db.get(
      `UPDATE ${queue} SET retry_at=$1
      WHERE ${key}=(SELECT ${key} FROM ${queue} WHERE sent_at IS NULL AND retry_at<=$2
        ORDER BY retry_at, ${key} LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`,
      now + 60000,
      now,
    );
    if (!job) return;
    const id = String(job[key]);
    const learner = invoice ? undefined : await this.store.byId(id);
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
              : completionLetter(learner!.name, learner!.voyage?.endings?.[0])),
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!result.ok) throw new Error('Delivery rejected');
    } catch {
      this.log.warn('Course email delivery failed. A retry is scheduled.');
      if (!this.stopped)
        await this.store.db.run(
          `UPDATE ${queue} SET retry_at=$1 WHERE ${key}=$2 AND sent_at IS NULL`,
          Date.now() + 300000,
          id,
        );
      return;
    }
    if (!this.stopped)
      await this.store.db.run(
        `UPDATE ${queue} SET sent_at=$1 ${invoice ? ',recipient=NULL,number=NULL,pdf=NULL' : ''} WHERE ${key}=$2`,
        Date.now(),
        id,
      );
  }
}
