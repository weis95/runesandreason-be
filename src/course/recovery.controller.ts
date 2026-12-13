import {
  BadRequestException,
  Body,
  Controller,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';

const derive = promisify(scrypt);
const invalid = () =>
  new BadRequestException('This reset link has expired or has already been used.');
@Controller('course/recovery')
export class RecoveryController {
  constructor(private readonly store: CourseStore) {}
  @Post('request') async request(@Body() body: unknown) {
    const data = z.object({ email: z.email().max(254) }).safeParse(body);
    if (!data.success) throw new BadRequestException('Enter a valid email address.');
    if (!env.RESEND_API_KEY || !env.RECOVERY_FROM)
      throw new ServiceUnavailableException('Recovery email is unavailable.');
    const email = data.data.email.toLowerCase();
    const user = this.store.byEmail(email);
    if (user) {
      const token = randomBytes(32).toString('hex');
      const now = Date.now(),
        digest = this.store.digest(token);
      const db = this.store.db;
      db.exec('BEGIN IMMEDIATE');
      let previous;
      let issued;
      try {
        previous = db
          .prepare('SELECT digest,expires FROM recovery WHERE learner=? AND expires>?')
          .get(user.id, now);
        issued = db
          .prepare(
            'INSERT INTO recovery VALUES(?,?,?) ON CONFLICT(learner) DO UPDATE SET digest=excluded.digest,expires=excluded.expires WHERE recovery.expires <= ?',
          )
          .run(user.id, digest, now + 1800000, now + 1740000);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      if (issued.changes) {
        const url = new URL('/recover', env.SITE_URL);
        url.hash = token;
        try {
          const sent = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + env.RESEND_API_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: env.RECOVERY_FROM,
              to: email,
              subject: 'Reset your Rune & Reason password',
              text:
                'Choose a new password within 30 minutes: ' +
                url.href +
                '\nIf you did not request this, you can ignore this message.',
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!sent.ok) throw new Error('Email delivery failed');
        } catch {
          // Only undo this issuance. A newer request or a completed reset wins.
          if (previous) {
            this.store.db
              .prepare('UPDATE recovery SET digest=?,expires=? WHERE learner=? AND digest=?')
              .run(previous.digest, previous.expires, user.id, digest);
          } else this.store.db.prepare('DELETE FROM recovery WHERE digest=?').run(digest);
          throw new ServiceUnavailableException('Recovery email is temporarily unavailable.');
        }
      }
    }
    return { ok: true };
  }
  @Post('reset') async reset(@Body() body: unknown) {
    const parsed = z
      .object({ token: z.string().regex(/^[a-f0-9]{64}$/), password: z.string().min(10).max(128) })
      .safeParse(body);
    if (!parsed.success) throw invalid();
    const digest = this.store.digest(parsed.data.token);
    if (
      !this.store.db
        .prepare('SELECT 1 FROM recovery WHERE digest=? AND expires>?')
        .get(digest, Date.now())
    )
      throw invalid();
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(parsed.data.password, salt, 64)) as Buffer;
    this.store.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.store.db
        .prepare('DELETE FROM recovery WHERE digest=? AND expires>? RETURNING learner')
        .get(digest, Date.now());
      if (!row) throw invalid();
      this.store.db
        .prepare('UPDATE learners SET hash=?,salt=? WHERE id=?')
        .run(hash.toString('hex'), salt, row.learner);
      this.store.db.prepare('DELETE FROM sessions WHERE learner=?').run(row.learner);
      this.store.db.exec('COMMIT');
    } catch (e) {
      this.store.db.exec('ROLLBACK');
      throw e;
    }
    return { ok: true };
  }
}
