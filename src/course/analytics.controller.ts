import { BadRequestException, Body, Controller, Get, Header, Ip, Post } from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CourseStore } from './course.store.js';

import { WriteLimit } from './write-limit.js';

const viewSchema = z.object({
  id: z.uuid(),
  visitor: z.uuid(),
  page: z.enum(['home', 'constellation', 'certificate']),
});
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}$/);
const campaignSchema = z.strictObject({
  journey: z.uuid(),
  campaign: slug,
  source: z.enum([
    'x',
    'facebook',
    'instagram',
    'tiktok',
    'youtube',
    'linkedin',
    'bluesky',
    'email',
    'reddit',
    'product-hunt',
  ]),
  content: slug,
  stage: z.enum(['visit', 'start', 'complete']),
});
const sealSchema = z.object({
  riddle: z.uuid(),
  answer: z.number().int().min(0).max(99),
});
const reportSchema = z.object({
  message: z.string().trim().min(10).max(3000),
  email: z
    .string()
    .trim()
    .pipe(z.union([z.email().max(254), z.literal('')]))
    .optional(),
});
@Controller('course')
export class AnalyticsController {
  private readonly views = new WriteLimit(120);
  private readonly riddles = new WriteLimit(20);
  private readonly reports = new WriteLimit(5);
  constructor(private readonly store: CourseStore) {}

  @Post('analytics/view') async view(@Body() body: unknown, @Ip() source: string) {
    this.views.check(source);
    const data = viewSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid analytics event.');
    const now = new Date().toISOString();
    await this.store.db.run(
      'INSERT INTO visitor_events(id,visitor,page,occurred_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      data.data.id,
      data.data.visitor,
      data.data.page,
      now,
    );
    return { ok: true };
  }

  @Post('analytics/campaign')
  async campaign(@Body() body: unknown, @Ip() source: string) {
    this.views.check(source);
    const data = campaignSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid campaign event.');
    const event = data.data;
    await this.store.db.run(
      'INSERT INTO campaign_events(journey,campaign,source,content,stage,occurred_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',
      event.journey,
      event.campaign,
      event.source,
      event.content,
      event.stage,
      new Date().toISOString(),
    );
    return { ok: true };
  }

  @Get('feedback/riddle')
  @Header('Cache-Control', 'no-store')
  async riddle(@Ip() source: string) {
    this.riddles.check(source);
    const flock = randomInt(4, 10);
    const change = randomInt(1, flock);
    const arriving = randomInt(2) === 1;
    const id = randomUUID();
    const expires = Date.now() + 600000;
    await this.store.db.run(
      'INSERT INTO raven_riddles(id,answer,expires) VALUES($1,$2,$3)',
      id,
      arriving ? flock + change : flock - change,
      expires,
    );
    const movement = arriving
      ? `${change} more ${change === 1 ? 'lands' : 'land'} beside them.`
      : `${change} ${change === 1 ? 'takes' : 'take'} flight.`;
    return {
      id,
      expires,
      question: `${flock} ravens perch on the gate. ${movement} How many are on the gate now?`,
    };
  }

  @Post('feedback') async report(@Body() body: unknown, @Ip() source: string) {
    this.reports.check(source);
    const seal = sealSchema.safeParse(body);
    const expired = () =>
      new BadRequestException({
        code: 'RIDDLE_EXPIRED',
        message: 'The seal has expired. Answer the fresh riddle below.',
      });
    if (!seal.success) throw expired();
    const riddle = await this.store.db.get(
      'SELECT answer,expires FROM raven_riddles WHERE id=$1',
      seal.data.riddle,
    );
    if (!riddle || Number(riddle.expires) <= Date.now()) throw expired();
    const correct = riddle.answer === seal.data.answer;
    const data = reportSchema.safeParse(body);
    if (correct && !data.success) {
      const field = data.error.issues[0]?.path[0];
      throw new BadRequestException(
        field === 'email'
          ? 'Enter a valid reply email or leave it blank.'
          : 'Describe the issue in 10 to 3,000 characters.',
      );
    }
    const consumed = await this.store.db.run(
      'DELETE FROM raven_riddles WHERE id=$1 AND expires>$2',
      seal.data.riddle,
      Date.now(),
    );
    if (!consumed) throw expired();
    if (!correct || !data.success)
      throw new BadRequestException({
        code: 'RIDDLE_WRONG',
        message: 'The raven keeper has closed the gate for thirty minutes.',
      });
    await this.store.db.run(
      'INSERT INTO bug_reports(id,message,email,created_at) VALUES($1,$2,$3,$4)',
      randomUUID(),
      data.data.message,
      data.data.email?.toLowerCase() || null,
      new Date().toISOString(),
    );
    return { ok: true };
  }
}
