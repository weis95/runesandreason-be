import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Ip,
  Logger,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { CourseStore } from './course.store.js';

import { encounter } from './encounters.js';
import { advanced, retryHint, winningMoves } from './quests.js';
import { WriteLimit } from './write-limit.js';

const derive = promisify(scrypt);
const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
  code: z.string().regex(/^\d{6}$/),
});
const sessionToken = (cookie = '') =>
  cookie.match(/(?:^|;\s*)rune_admin_session=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '';
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/api/course/admin',
};

function matchingStep(secret: string, code: string, at = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const normalized = secret.toUpperCase();
  let bits = '';
  for (const char of normalized) bits += alphabet.indexOf(char).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g)?.map((chunk) => parseInt(chunk, 2)) ?? []);
  for (const offset of [-1, 0, 1]) {
    const step = Math.floor(at / 30000) + offset;
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const digest = createHmac('sha1', key).update(counter).digest();
    const index = digest[digest.length - 1] & 15;
    const value = digest.readUInt32BE(index) & 0x7fffffff;
    const expected = String(value % 1000000).padStart(6, '0');
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return step;
  }
  return null;
}

@Controller('course/admin')
export class AdminController {
  private readonly attempts = new WriteLimit(10);
  private readonly audit = new Logger('OwnerConsole');
  constructor(private readonly store: CourseStore) {}

  @Post('unlock') async unlock(
    @Body() body: unknown,
    @Ip() source: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = loginSchema.safeParse(body);
    const now = Date.now();
    this.attempts.check(source);
    if (
      !parsed.success ||
      !env.ADMIN_EMAIL ||
      !env.ADMIN_PASSWORD_HASH ||
      !env.ADMIN_PASSWORD_SALT ||
      !env.ADMIN_TOTP_SECRET
    )
      throw new UnauthorizedException(
        'Admin access is unavailable or the credentials are incorrect.',
      );
    const { email, password, code } = parsed.data;
    const candidate = (await derive(password, env.ADMIN_PASSWORD_SALT, 64)) as Buffer;
    const expected = Buffer.from(env.ADMIN_PASSWORD_HASH, 'hex');
    const step = matchingStep(env.ADMIN_TOTP_SECRET, code);
    if (
      email.toLowerCase() !== env.ADMIN_EMAIL ||
      candidate.length !== expected.length ||
      !timingSafeEqual(candidate, expected) ||
      step === null
    )
      throw new UnauthorizedException(
        'Admin access is unavailable or the credentials are incorrect.',
      );
    const claimed = this.store.db
      .prepare(
        `INSERT INTO owner_codes(slot,step) VALUES(1,?)
      ON CONFLICT(slot) DO UPDATE SET step=excluded.step WHERE step<excluded.step`,
      )
      .run(step);
    if (!claimed.changes) throw new UnauthorizedException('Use the next authenticator code.');
    const token = randomBytes(32).toString('hex');
    const expiry = now + 15 * 60 * 1000;
    this.store.db.prepare('DELETE FROM admin_sessions').run();
    this.store.db
      .prepare('INSERT INTO admin_sessions(token,expires) VALUES(?,?)')
      .run(this.sessionDigest(token), expiry);
    this.audit.log('Owner session opened');
    response.cookie('rune_admin_session', token, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    return { ok: true, expiresAt: new Date(expiry).toISOString() };
  }

  private sessionDigest(token: string) {
    return createHmac('sha256', env.ADMIN_TOTP_SECRET ?? '')
      .update(
        JSON.stringify([env.ADMIN_EMAIL, env.ADMIN_PASSWORD_HASH, env.ADMIN_PASSWORD_SALT, token]),
      )
      .digest('hex');
  }
  private requireOwner(cookie = '') {
    const token = sessionToken(cookie);
    if (
      !env.ADMIN_EMAIL ||
      !env.ADMIN_TOTP_SECRET ||
      !env.ADMIN_PASSWORD_HASH ||
      !env.ADMIN_PASSWORD_SALT ||
      !token ||
      !this.store.db
        .prepare('SELECT 1 FROM admin_sessions WHERE token=? AND expires>?')
        .get(this.sessionDigest(token), Date.now())
    )
      throw new UnauthorizedException('Unlock the owner console to continue.');
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('preview')
  preview(@Headers('cookie') cookie: string, @Body() body: unknown) {
    this.requireOwner(cookie);
    const input = z
      .object({
        id: z
          .number()
          .int()
          .min(0)
          .max(winningMoves.length - 1),
        action: z.enum(['open', 'play', 'answer']),
        moves: z.array(z.number().int().min(0).max(6)).max(8),
      })
      .safeParse(body);
    if (!input.success) throw new BadRequestException();
    const { id, action, moves } = input.data;
    const lesson = advanced[id];
    if (action === 'answer') {
      const correct = JSON.stringify(moves) === JSON.stringify(winningMoves[id]);
      return { correct, message: correct ? lesson?.lesson : retryHint(id) };
    }
    if (!lesson) return {};
    return {
      evidence: lesson.evidence,
      instruction: lesson.instruction,
      encounter: encounter(id, action === 'open' ? [] : moves),
    };
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('overview')
  overview(@Headers('cookie') cookie: string) {
    this.requireOwner(cookie);
    this.audit.log('Owner viewed dashboard');
    const db = this.store.db;
    const visitors = db
      .prepare(
        `SELECT COUNT(DISTINCT visitor) AS uniqueVisitors,
      COUNT(*) AS pageViews FROM visitor_events WHERE occurred_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')`,
      )
      .get() as Record<string, number>;
    const users = db
      .prepare(
        `SELECT COUNT(*) AS total,
      SUM(CASE WHEN created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') THEN 1 ELSE 0 END) AS newLast30Days,
      SUM(CASE WHEN paid=1 THEN 1 ELSE 0 END) AS paidMembers,
      SUM(CASE WHEN checkout IS NOT NULL AND paid=0 AND NOT EXISTS (SELECT 1 FROM failed_checkouts f WHERE f.session=learners.checkout) THEN 1 ELSE 0 END) AS pendingPayments
      FROM learners`,
      )
      .get() as Record<string, number>;
    const logins = db
      .prepare(
        "SELECT COUNT(*) AS total FROM login_events WHERE occurred_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days')",
      )
      .get() as { total: number };
    const dailyVisitors = db
      .prepare(
        `SELECT strftime('%Y-%m-%d',occurred_at) AS day,
      COUNT(DISTINCT visitor) AS visitors,COUNT(*) AS views FROM visitor_events
      WHERE occurred_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-14 days') GROUP BY day ORDER BY day`,
      )
      .all();
    const topPages = db
      .prepare(
        `SELECT page,COUNT(*) AS views,COUNT(DISTINCT visitor) AS visitors
      FROM visitor_events WHERE occurred_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') GROUP BY page ORDER BY views DESC LIMIT 10`,
      )
      .all();
    const learners = db
      .prepare(
        `SELECT substr(l.id,1,13) AS reference,l.paid,l.created_at,
      (SELECT COUNT(*) FROM progress p WHERE p.learner=l.id) AS completedQuests,
      (SELECT COUNT(*) FROM login_events e WHERE e.learner=l.id) AS loginCount,
      (SELECT MAX(occurred_at) FROM login_events e WHERE e.learner=l.id) AS lastLogin
      FROM learners l ORDER BY l.created_at DESC LIMIT 500`,
      )
      .all();
    const recentLogins = db
      .prepare(
        `SELECT substr(l.id,1,13) AS reference,e.occurred_at AS occurredAt FROM login_events e
      JOIN learners l ON l.id=e.learner ORDER BY e.occurred_at DESC LIMIT 100`,
      )
      .all();
    const bugReports = db
      .prepare(
        'SELECT id,message,email,created_at AS createdAt FROM bug_reports ORDER BY created_at DESC LIMIT 100',
      )
      .all();
    const failedPayments = db.prepare('SELECT COUNT(*) AS total FROM failed_checkouts').get() as {
      total: number;
    };
    return {
      generatedAt: new Date().toISOString(),
      retentionDays: { analytics: 90, loginHistory: 90, bugReports: 180 },
      visitors: {
        unique30Days: Number(visitors.uniqueVisitors ?? 0),
        views30Days: Number(visitors.pageViews ?? 0),
        daily: dailyVisitors,
        topPages,
      },
      users: {
        total: Number(users.total ?? 0),
        newLast30Days: Number(users.newLast30Days ?? 0),
        loginsLast30Days: Number(logins.total ?? 0),
        learners,
        recentLogins,
      },
      billing: {
        paidMemberships: Number(users.paidMembers ?? 0),
        pendingPayments: Number(users.pendingPayments ?? 0),
        failedCheckoutsRecorded: Number(failedPayments.total ?? 0),
        recordedGrossEstimateCents: Number(users.paidMembers ?? 0) * 2900,
        currency: 'EUR',
        note: 'Estimate from recorded paid memberships at the configured one-time price; excludes refunds and fees.',
      },
      bugReports,
    };
  }

  @Post('lock') lock(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = sessionToken(cookie);
    if (token)
      this.store.db
        .prepare('DELETE FROM admin_sessions WHERE token=?')
        .run(this.sessionDigest(token));
    response.clearCookie('rune_admin_session', cookieOptions);
    return { ok: true };
  }
}
