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
  Query,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.config.js';
import { OwnerOriginGuard } from '../security/owner-origin.guard.js';
import { CourseStore } from './course.store.js';
import { customerPage, overviewData } from './owner-overview.js';
import { beginPasskey, finishPasskey } from './owner-passkey.js';
import { digest, idleMs, recordOwnerEvent } from './owner-setup.js';

import { encounter } from './encounters.js';
import { advanced, correctMoves, resultNote, retryHint, winningMoves } from './quests.js';
import { WriteLimit } from './write-limit.js';

const sessionToken = (cookie = '') =>
  cookie.match(/(?:^|;\s*)rune_admin_session=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '';
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/api/course/admin',
};

@Controller('course/admin')
@UseGuards(OwnerOriginGuard)
export class AdminController {
  private readonly attempts = new WriteLimit(10);
  private readonly audit = new Logger('OwnerConsole');
  constructor(private readonly store: CourseStore) {}

  private async authenticate<T>(source: string, operation: () => Promise<T>) {
    try {
      this.attempts.check(source);
      return await operation();
    } catch (error) {
      await recordOwnerEvent(this.store.db, 'login_failed');
      throw error;
    }
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('passkey')
  options(@Body() body: unknown, @Ip() source: string) {
    return this.authenticate(source, () => beginPasskey(this.store.db, body));
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('unlock')
  async unlock(
    @Body() body: unknown,
    @Ip() source: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { token, expiry } = await this.authenticate(source, () =>
      finishPasskey(this.store.db, body),
    );
    this.audit.log('Owner session opened');
    response.cookie('rune_admin_session', token, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    return { ok: true, expiresAt: new Date(expiry).toISOString() };
  }

  private async requireOwner(cookie = '') {
    const token = sessionToken(cookie);
    const now = Date.now();
    if (
      !token ||
      !(await this.store.db.run(
        'UPDATE admin_sessions SET idle_until=LEAST(expires,$1) WHERE token=$2 AND expires>$3 AND idle_until>$4',
        now + idleMs,
        digest(token),
        now,
        now,
      ))
    )
      throw new UnauthorizedException('Unlock the owner console to continue.');
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('activity')
  async activity(@Headers('cookie') cookie: string) {
    await this.requireOwner(cookie);
    return { ok: true };
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('preview')
  async preview(@Headers('cookie') cookie: string, @Body() body: unknown) {
    await this.requireOwner(cookie);
    const input = z
      .object({
        id: z
          .number()
          .int()
          .min(0)
          .max(winningMoves.length - 1),
        action: z.enum(['open', 'play', 'answer']),
        moves: z.array(z.number().int().min(0).max(6)).max(24),
      })
      .safeParse(body);
    if (!input.success) throw new BadRequestException();
    const { id, action, moves } = input.data;
    const lesson = advanced[id];
    if (action === 'answer') {
      const correct = correctMoves(id, moves);
      return { correct, message: correct ? resultNote(id, {}, moves) : retryHint(id, {}, moves) };
    }
    if (!lesson) return {};
    const frame = encounter(id, action === 'open' ? [] : moves);
    return {
      evidence: frame.mission?.board.title ?? lesson.evidence,
      instruction: frame.mission?.board.task ?? lesson.instruction,
      encounter: frame,
    };
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('overview')
  async overview(@Headers('cookie') cookie: string, @Query('days') days?: string) {
    await this.requireOwner(cookie);
    this.audit.log('Owner viewed dashboard');
    return overviewData(this.store.db, days);
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('learners')
  async learners(@Headers('cookie') cookie: string, @Query() query: unknown) {
    await this.requireOwner(cookie);
    return customerPage(this.store.db, query);
  }

  @Post('lock') async lock(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = sessionToken(cookie);
    if (
      token &&
      (await this.store.db.run('DELETE FROM admin_sessions WHERE token=$1', digest(token)))
    )
      await recordOwnerEvent(this.store.db, 'logout');
    response.clearCookie('rune_admin_session', cookieOptions);
    return { ok: true };
  }
}
