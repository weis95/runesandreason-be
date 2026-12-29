import { Injectable, Logger } from '@nestjs/common';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';
import { returnedCount } from './familiars.js';
import { invoiceLetter } from './invoice-email.js';
import { completionLetter, guildLetter } from './player-email.js';
import { liveCount, rhythmSchema } from './rhythm.js';
import { watchLetter } from './watch-email.js';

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
    if (!this.stopped) await this.deliverReminder();
  }

  private lastQueue = 0;
  /** Sends one due watch reminder. The watch is rechecked at send time. */
  async deliverReminder(now = Date.now()) {
    if (now - this.lastQueue >= 300000) {
      this.lastQueue = now;
      await this.store.queueReminders(now);
    }
    const job = await this.store.db.get<{ learner: string; day: string; template: number }>(
      `UPDATE watch_reminders SET retry_at=$1
      WHERE (learner,day)=(SELECT learner,day FROM watch_reminders WHERE sent_at IS NULL AND retry_at<=$2
        ORDER BY retry_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING learner,day,template`,
      now + 60000,
      now,
    );
    if (!job) return;
    const learner = await this.store.byId(job.learner);
    const parsed = rhythmSchema.safeParse(
      (
        await this.store.db.get<{ rhythm: unknown }>(
          'SELECT rhythm FROM learners WHERE id=$1',
          job.learner,
        )
      )?.rhythm,
    );
    const r = parsed.success ? parsed.data : undefined;
    // Played since queueing, switched off, or the day is over: close the job without sending.
    const stale =
      !learner ||
      !r?.remind ||
      !r.stop ||
      r.last === job.day ||
      liveCount(r, job.day) === 0 ||
      new Date(now + r.offset * 60000).toISOString().slice(0, 10) !== job.day;
    if (!stale) {
      try {
        const result = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + env.RESEND_API_KEY,
            'Content-Type': 'application/json',
            'Idempotency-Key': 'watch-reminder/' + job.learner + '/' + job.day,
          },
          body: JSON.stringify({
            to: learner.email,
            ...watchLetter(
              job.learner,
              r.stop!,
              learner.name,
              job.template,
              r.count,
              r.embers,
              await returnedCount(this.store.db, job.learner),
            ),
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!result.ok) throw new Error('Delivery rejected');
      } catch {
        this.log.warn('Watch reminder delivery failed. A retry is scheduled.');
        if (!this.stopped)
          await this.store.db.run(
            'UPDATE watch_reminders SET retry_at=$1 WHERE learner=$2 AND day=$3 AND sent_at IS NULL',
            now + 300000,
            job.learner,
            job.day,
          );
        return;
      }
    }
    if (!this.stopped)
      await this.store.db.run(
        'UPDATE watch_reminders SET sent_at=$1 WHERE learner=$2 AND day=$3',
        stale ? -now : now,
        job.learner,
        job.day,
      );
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
          to: invoice ? String(job.recipient) : learner!.email,
          ...(invoice
            ? invoiceLetter(id, String(job.number), String(job.pdf))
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
