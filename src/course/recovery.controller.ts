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
    const user = await this.store.byEmail(email);
    if (user) {
      const token = randomBytes(32).toString('hex');
      const now = Date.now(),
        digest = this.store.digest(token);
      const { previous, issued } = await this.store.db.transaction(async (db) => {
        const previous = await db.get(
          'SELECT digest,expires FROM recovery WHERE learner=$1 AND expires>$2 FOR UPDATE',
          user.id,
          now,
        );
        const issued = await db.run(
          'INSERT INTO recovery VALUES($1,$2,$3) ON CONFLICT(learner) DO UPDATE SET digest=excluded.digest,expires=excluded.expires WHERE recovery.expires <= $4',
          user.id,
          digest,
          now + 1800000,
          now + 1740000,
        );
        return { previous, issued };
      });
      if (issued) {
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
                'Choose a new password within 30 minutes using this link.\n' +
                url.href +
                '\n\nResetting your password signs you out on all devices. You keep your saved progress and guild access. If you did not request this, you can ignore this message.',
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!sent.ok) throw new Error('Email delivery failed');
        } catch {
          // Only undo this issuance. A newer request or a completed reset wins.
          if (previous) {
            await this.store.db.run(
              'UPDATE recovery SET digest=$1,expires=$2 WHERE learner=$3 AND digest=$4',
              previous.digest,
              previous.expires,
              user.id,
              digest,
            );
          } else await this.store.db.run('DELETE FROM recovery WHERE digest=$1', digest);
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
      !(await this.store.db.get(
        'SELECT 1 FROM recovery WHERE digest=$1 AND expires>$2',
        digest,
        Date.now(),
      ))
    )
      throw invalid();
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(parsed.data.password, salt, 64)) as Buffer;
    await this.store.db.transaction(async (db) => {
      const row = await db.get(
        'DELETE FROM recovery WHERE digest=$1 AND expires>$2 RETURNING learner',
        digest,
        Date.now(),
      );
      if (!row) throw invalid();
      await db.run(
        'UPDATE learners SET hash=$1,salt=$2 WHERE id=$3',
        hash.toString('hex'),
        salt,
        row.learner,
      );
      await db.run('DELETE FROM sessions WHERE learner=$1', row.learner);
    });
    return { ok: true };
  }
}
