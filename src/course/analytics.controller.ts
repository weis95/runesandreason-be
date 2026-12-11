import { BadRequestException, Body, Controller, Ip, Post } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CourseStore } from './course.store.js';

import { WriteLimit } from './write-limit.js';

const viewSchema = z.object({
  id: z.uuid(),
  visitor: z.uuid(),
  page: z.enum(['home', 'constellation', 'certificate']),
});
const reportSchema = z.object({
  message: z.string().trim().min(10).max(3000),
  email: z.email().max(254).optional().or(z.literal('')),
});
@Controller('course')
export class AnalyticsController {
  private readonly views = new WriteLimit(120);
  private readonly reports = new WriteLimit(5);
  constructor(private readonly store: CourseStore) {}

  @Post('analytics/view') view(@Body() body: unknown, @Ip() source: string) {
    this.views.check(source);
    const data = viewSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid analytics event.');
    const now = new Date().toISOString();
    this.store.db
      .prepare('INSERT OR IGNORE INTO visitor_events(id,visitor,page,occurred_at) VALUES(?,?,?,?)')
      .run(data.data.id, data.data.visitor, data.data.page, now);
    return { ok: true };
  }

  @Post('feedback') report(@Body() body: unknown, @Ip() source: string) {
    this.reports.check(source);
    const data = reportSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Describe the issue in 10 to 3,000 characters.');
    this.store.db
      .prepare('INSERT INTO bug_reports(id,message,email,created_at) VALUES(?,?,?,?)')
      .run(
        randomUUID(),
        data.data.message,
        data.data.email?.toLowerCase() || null,
        new Date().toISOString(),
      );
    return { ok: true };
  }
}
